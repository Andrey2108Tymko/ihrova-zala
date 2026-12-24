// Резервна копія прогресу на Mac (server.js → /api/save), щоб він не губився,
// коли змінюється адреса сервера чи браузер. Кожен гравець має свій профіль (ім’я).
// SITE_STATIC — гра відкрита з інтернету (GitHub Pages, https): сервера Mac немає,
// прогрес живе лише в цьому браузері, а ігри працюють офлайн через sw.js.
const SITE_STATIC = location.protocol === 'https:';
const Sync = {
  on: !SITE_STATIC && /^http:$/.test(location.protocol),
  timer: null,
  get profile() { try { return localStorage.getItem('arcade-profile') || ''; } catch (e) { return ''; } },
  set profile(v) { try { localStorage.setItem('arcade-profile', v); } catch (e) {} },
  get ts() { try { return +localStorage.getItem('arcade-ts') || 0; } catch (e) { return 0; } },
  set ts(v) { try { localStorage.setItem('arcade-ts', String(v)); } catch (e) {} },
  dump() {
    const o = {};
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('arcade:')) o[k] = localStorage.getItem(k); } catch (e) {}
    return o;
  },
  apply(data, ts) {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('arcade:')) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(data || {})) if (k.startsWith('arcade:') && typeof v === 'string') localStorage.setItem(k, v);
    } catch (e) {}
    Sync.ts = ts || Date.now();
  },
  url() { return '/api/save?p=' + encodeURIComponent(Sync.profile); },
  changed() {
    if (!Sync.on || !Sync.profile) return;
    Sync.ts = Date.now();
    clearTimeout(Sync.timer); Sync.timer = setTimeout(() => { Sync.timer = null; Sync.push(); }, 700);
  },
  push(beacon) {
    if (!Sync.on || !Sync.profile) return Promise.resolve();
    const body = JSON.stringify({ ts: Sync.ts || Date.now(), data: Sync.dump() });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon(Sync.url(), body); return Promise.resolve(); }
    return fetch(Sync.url(), { method: 'POST', body, keepalive: true }).catch(() => {});
  },
  async load(name) { const r = await fetch('/api/save?p=' + encodeURIComponent(name)); return r.json(); },
  async list() { const r = await fetch('/api/profiles'); return r.json(); },
  // Початковий прогрес для сайту (вписує build-site.js) — застосовується один раз, якщо браузер порожній.
  seed(data) {
    try {
      if (!SITE_STATIC || localStorage.getItem('arcade-seeded')) return;
      localStorage.setItem('arcade-seeded', '1');
      if (!Object.keys(localStorage).some(k => k.startsWith('arcade:'))) Sync.apply(data);
    } catch (e) {}
  },
};
if (SITE_STATIC && 'serviceWorker' in navigator) addEventListener('load', () => {
  navigator.serviceWorker.register(new URL(location.pathname.includes('/games/') ? '../sw.js' : 'sw.js', location.href), { updateViaCache: 'none' }).then(reg => {
    // застосунок з іконки на iPhone часто «прокидається» з пам'яті без перезавантаження — тоді теж перевіряємо оновлення
    let last = Date.now();
    const check = () => { if (Date.now() - last > 30000) { last = Date.now(); reg.update().catch(() => {}); } };
    addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('focus', check);
    setInterval(() => { if (!document.hidden) { last = 0; check(); } }, 10 * 60000);
  }).catch(() => {});
});
// вийшла нова версія ігор — головна сторінка перезавантажується сама (гру посеред партії не чіпаємо)
if (SITE_STATIC && 'serviceWorker' in navigator && navigator.serviceWorker.controller && !location.pathname.includes('/games/'))
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
addEventListener('pagehide', () => { if (Sync.timer) { clearTimeout(Sync.timer); Sync.timer = null; Sync.push(true); } });
Sync.seed({"arcade:platformer":"{\"unlocked\":2,\"coins\":{\"0\":12},\"label\":\"Пройдено 1 з 6\"}","arcade:towers":"{\"unlocked\":23,\"stars\":{\"0\":1,\"1\":1,\"2\":1,\"3\":2,\"4\":2,\"5\":3,\"6\":2,\"7\":3,\"8\":2,\"9\":2,\"10\":1,\"11\":2,\"12\":2,\"13\":2,\"14\":3,\"15\":2,\"16\":3,\"17\":3,\"18\":3,\"19\":3,\"20\":2,\"21\":2},\"endless\":{},\"label\":\"Карти: 22 з 40 · ★ 47/120\"}","arcade:match3":"{\"unlocked\":3,\"done\":{\"0\":1310,\"1\":1440},\"label\":\"Пройдено 2 з 20\"}","arcade:blocks":"{\"best\":226,\"label\":\"Рекорд: 226\"}","arcade:golf":"{\"unlocked\":4,\"best\":{\"0\":1,\"1\":1,\"2\":2},\"label\":\"Лунок: 3 з 9\"}","arcade:runner":"{\"best\":387,\"label\":\"Рекорд: 387\"}","arcade:memory":"{\"mid\":17,\"label\":\"Найкраще: 4 × 4 — 17 ход.\"}","arcade:snake":"{\"best\":0,\"label\":\"Рекорд: 0\"}","arcade:clicker":"{\"gold\":0,\"total\":0,\"clicks\":0,\"own\":{},\"saved\":1797884130461,\"label\":\"Золото: 0 · 0/с\"}"});
