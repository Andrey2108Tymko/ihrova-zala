// Згенеровано build-site.js
const CACHE = 'arcade-284fccc2ee';
const FILES = [
 "./",
 "./index.html",
 "./manifest.webmanifest",
 "./games/battleship.html",
 "./games/blocks.html",
 "./games/boxes.html",
 "./games/checkers.html",
 "./games/clicker.html",
 "./games/code.html",
 "./games/common.css",
 "./games/common.js",
 "./games/connect4.html",
 "./games/drift.html",
 "./games/dungeon.html",
 "./games/farm.html",
 "./games/golf.html",
 "./games/match3.html",
 "./games/memory.html",
 "./games/mines.html",
 "./games/net.js",
 "./games/nonogram.html",
 "./games/pipes.html",
 "./games/platformer.html",
 "./games/pong.html",
 "./games/reversi.html",
 "./games/runner.html",
 "./games/snake.html",
 "./games/sudoku.html",
 "./games/sync.js",
 "./games/tanks.html",
 "./games/towers.html",
 "./icons/icon-180.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { return (req.mode === 'navigate' && await c.match('./index.html')) || Response.error(); }
  }));
});
