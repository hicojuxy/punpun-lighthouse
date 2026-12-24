// 进游戏前的进度条。单独一个小文件，最先跑起来，后面的大文件还在路上它就能动
(() => {
  const root = document.getElementById('boot'), $ = (s) => root.querySelector(s), bar = $('#bar i'), num = $('#pct'), say = $('#stage'), tip = $('#bootTip'), t0 = performance.now();
  const TIPS = ['胖了力气大，瘦了跳得高', '空中按“爪”，会一屁股坐下去', '小鱼干攒够了，螃蟹裁缝送帽子', '大海里只有巨胖浮得起来', '点亮灯塔以后，还有一整片远海', '老鼠天黑才出来，跑近了它会听见', '地上的爪印会带你去该去的地方', '踩进绿光柱跳一下，就能飞起来'];
  let real = 0, shown = 0, over = false, moved = t0, turn = Math.floor(Math.random() * TIPS.length); const hint = () => { tip.textContent = TIPS[turn++ % TIPS.length]; }; hint();
  // 下载：每到一个文件记一笔，大文件分量重。这一段占前 55%
  const heavy = (u) => (/three\.core/.test(u) ? 7 : /three\.module/.test(u) ? 6 : /\.woff2/.test(u) ? 14 : 1), want = [...document.querySelectorAll('link[rel=modulepreload], link[rel=preload], script[type=module]')].map((l) => l.href || l.src), all = want.reduce((n, u) => n + heavy(u), 0), start = () => { const got = new Set(performance.getEntriesByType('resource').filter((e) => e.responseEnd > 0).map((e) => e.name)); return (want.reduce((n, u) => n + (got.has(u) ? heavy(u) : 0), 0) / all) * 55; };
  const draw = () => { const n = Math.min(100, Math.floor(shown)); bar.style.transform = `scaleX(${Math.min(1, (shown + 2.5) / 100)})`; // 多给一点，靠慢过渡自己滑过去：主线程忙的时候它也在动
    num.textContent = `${n}%`; root.setAttribute('aria-valuenow', n); };
  const timer = setInterval(() => { if (over) return; if (real < 55) { const d = start(); if (d > real + 0.1) { real = d; moved = performance.now(); } } shown = shown < real ? Math.min(real, shown + Math.max(0.6, (real - shown) * 0.25)) : Math.max(shown, Math.min(90, shown + 0.2)); draw(); if (performance.now() - moved > 20000) { moved = performance.now(); say.textContent = real < 55 ? '网有点慢，还在下载' : '还在准备，这台设备要多等一会儿'; $('#again').hidden = false; } }, 100), tips = setInterval(hint, 3600); // 真进度没动，也每半秒往前挪 1%，最多到 90
  const stop = () => { over = true; clearInterval(timer); clearInterval(tips); };
  function fail(why) { if (over) return; stop(); root.classList.add('bad'); say.textContent = /webgl/i.test(why) ? '这个浏览器画不了三维画面，换新一点的 Chrome、Edge 或 Safari 试试' : '没加载完，多半是网断了一下'; tip.textContent = ''; $('#again').hidden = false; }
  $('#again').onclick = () => location.reload(); addEventListener('error', (e) => { if (e.target?.tagName === 'SCRIPT' || e.message) fail(e.message ?? ''); }, true);
  window.boot = {
    at(p, label) { if (over) return; if (p > real) { real = p; moved = performance.now(); } if (shown < real - 12) shown = real - 12; if (label && say.textContent !== label) say.textContent = label; draw(); },
    fail, done() { if (over) return Promise.resolve(); stop(); shown = 100; bar.style.transitionDuration = '.2s'; say.textContent = '到了'; draw(); return new Promise((ok) => setTimeout(() => { root.classList.add('off'); setTimeout(() => root.remove(), 320); ok(); }, 260)); },
  };
})();
