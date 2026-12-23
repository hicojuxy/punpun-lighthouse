// 够用的 WebSocket 服务端（RFC 6455）：只收短文本，不支持分片和压缩
import { createHash } from 'node:crypto';

const frame = (op, data) => {
  const n = data.length, head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null;
  if (!head) throw new RangeError('消息太长');
  return Buffer.concat([head, data]);
};
export function accept(req, socket, { open, message, close }) {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') return void socket.destroy();
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
  socket.setNoDelay(true); socket.setTimeout(0);
  let buf = Buffer.alloc(0), alive = true, done = false;
  const end = () => { if (done) return; done = true; clearInterval(ping); socket.destroy(); close(); };
  const ping = setInterval(() => { if (!alive) return end(); alive = false; socket.write(frame(9, Buffer.alloc(0))); }, 25000);
  ping.unref();
  socket.on('error', end); socket.on('close', end); socket.on('end', end);
  open({ send: (s) => { if (!done && socket.writableLength < 200000) socket.write(frame(1, Buffer.from(s))); }, close: end });
  socket.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    while (!done && buf.length >= 2) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2;
      if (!(buf[0] & 128) || !(buf[1] & 128) || n === 127) return end();
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; }
      if (n > 1024) return end();
      if (buf.length < at + 4 + n) return;
      const data = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= buf[at + (i & 3)];
      buf = buf.subarray(at + 4 + n); alive = true;
      if (op === 8) { socket.write(frame(8, data.subarray(0, 2))); return end(); }
      if (op === 9) socket.write(frame(10, data)); else if (op === 1) message(data.toString()); else if (op !== 10) return end();
    }
  });
}
