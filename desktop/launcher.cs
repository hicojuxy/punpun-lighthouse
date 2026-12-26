// 胖胖历险记 Windows 本地版：整个游戏打在这一个文件里。
// 打开后在本机 127.0.0.1 起一个只读的小服务，再用系统自带的 Edge（没有就用 Chrome）开一个独立窗口。
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("胖胖历险记")]
[assembly: AssemblyProduct("胖胖历险记")]
[assembly: AssemblyVersion("2.0.0.0")]

static class Launcher {
  const int Port = 47615; // 固定端口：存档跟着地址走，换端口就找不到存档了
  static readonly Assembly Self = Assembly.GetExecutingAssembly();
  static readonly HashSet<string> Files = new HashSet<string>(Self.GetManifestResourceNames());

  [STAThread] static int Main(string[] args) {
    string url = "http://127.0.0.1:" + Port + "/"; TcpListener server = null;
    try { server = new TcpListener(IPAddress.Loopback, Port); server.ExclusiveAddressUse = true; server.Start(); } catch (SocketException) { server = null; }
    if (server == null && !Ours(url)) { MessageBox.Show("端口 " + Port + " 被别的程序占着，游戏开不了。关掉它再试一次。", "胖胖历险记"); return 1; }
    if (server != null) { var t = new Thread(delegate() { while (true) { TcpClient c; try { c = server.AcceptTcpClient(); } catch { return; } ThreadPool.QueueUserWorkItem(delegate { Serve(c); }); } }); t.IsBackground = true; t.Start(); }
    if (args.Length > 0 && args[0] == "--serve") { Thread.Sleep(args.Length > 1 ? int.Parse(args[1]) * 1000 : Timeout.Infinite); return 0; }
    string home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PunpunLighthouse"), browser = Find("msedge.exe") ?? Find("chrome.exe");
    if (browser == null) { Process.Start(url); MessageBox.Show("没找到 Edge 或 Chrome，已经用默认浏览器打开。玩完再关这个小窗口。", "胖胖历险记"); return 0; }
    var p = Process.Start(new ProcessStartInfo(browser, "--app=" + url + " --user-data-dir=\"" + home + "\" --start-maximized --no-first-run --no-default-browser-check --force_high_performance_gpu --autoplay-policy=no-user-gesture-required") { UseShellExecute = false });
    p.WaitForExit(); return 0;
  }
  static bool Ours(string url) { try { using (var w = new WebClient()) { w.Encoding = Encoding.UTF8; return w.DownloadString(url).Contains("胖胖历险记"); } } catch { return false; } }
  static string Find(string exe) {
    foreach (var root in new[] { Registry.CurrentUser, Registry.LocalMachine }) using (var k = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe)) { var v = k == null ? null : k.GetValue(null) as string; if (v != null && File.Exists(v.Trim('"'))) return v.Trim('"'); }
    return null;
  }
  static string Type(string f) { switch (Path.GetExtension(f)) { case ".html": return "text/html; charset=utf-8"; case ".js": return "text/javascript; charset=utf-8"; case ".css": return "text/css; charset=utf-8"; case ".woff2": return "font/woff2"; case ".png": return "image/png"; case ".webmanifest": return "application/manifest+json"; default: return "text/plain; charset=utf-8"; } }
  static void Serve(TcpClient c) {
    try { using (c) { c.ReceiveTimeout = c.SendTimeout = 10000; var s = c.GetStream(); var r = new StreamReader(s, Encoding.ASCII, false, 4096); string line = r.ReadLine(), host = "", h; if (line == null) return; for (int i = 0; i < 100 && !string.IsNullOrEmpty(h = r.ReadLine()); i++) if (h.StartsWith("Host:", StringComparison.OrdinalIgnoreCase)) host = h.Substring(5).Trim();
      var a = line.Split(' '); string path = a.Length > 1 ? Uri.UnescapeDataString(a[1].Split('?')[0]).TrimStart('/') : ""; if (path == "") path = "index.html"; bool ok = a[0] == "GET" && host == "127.0.0.1:" + Port && Files.Contains(path); byte[] body = Encoding.UTF8.GetBytes("没有这个页面");
      if (ok) using (var f = Self.GetManifestResourceStream(path)) using (var m = new MemoryStream()) { f.CopyTo(m); body = m.ToArray(); }
      var head = Encoding.ASCII.GetBytes("HTTP/1.1 " + (ok ? "200 OK" : "404 Not Found") + "\r\nContent-Type: " + (ok ? Type(path) : "text/plain; charset=utf-8") + "\r\nContent-Length: " + body.Length + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n"); s.Write(head, 0, head.Length); s.Write(body, 0, body.Length); s.Flush(); } } catch (IOException) { } catch (SocketException) { } catch (ObjectDisposedException) { }
  }
}
