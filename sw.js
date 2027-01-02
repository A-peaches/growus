// 홈 화면에 설치하기 위한 작은 서비스 워커 (make_web.py가 웹/sw.js로 옮기고 버전을 적는다)
// 게임 화면 껍데기(index.html, index.js, 아이콘)만 grow-shell 상자에 넣어 두고, 인터넷이 끊겼을 때만 그것을 보여 준다
// 손대지 않는 것: 게임 자료 조각(game-*.json, web.html이 grow-parts 상자에 따로 넣는다), 엔진(index.wasm),
// 새 버전 확인(version.json), 서버(/api/). 이것들은 브라우저가 늘 하던 대로 받는다
const VER = '0.101 · 01.02 13:42';
const SHELL = 'grow-shell-' + VER;
const KEEP = /\/(index\.html|index\.js|index\.audio(\.position)?\.worklet\.js|manifest\.webmanifest|favicon\.png|apple-touch-icon\.png|icon-192\.png|icon-512\.png|maskable-512\.png|title\.png|logo\.png)?$/;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(['./', 'index.js', 'manifest.webmanifest', 'icon-192.png', 'title.png', 'logo.png']
    .map(n => c.add(new Request(n, { cache: 'reload' })).catch(() => 0)))));      // 하나가 안 와도 설치는 된다
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('grow-shell-') && k !== SHELL) await caches.delete(k);   // grow-parts는 그대로 둔다
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || !KEEP.test(u.pathname)) return;
  e.respondWith((async () => {
    try {
      const got = await fetch(r);                      // 늘 새로 받아 본다 (새 버전이 바로 나오게)
      if (got.ok) { const c = await caches.open(SHELL); await c.put(r, got.clone()); }
      return got;
    } catch (err) {
      const c = await caches.open(SHELL);
      return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && await c.match(new URL('./', location.href).href)) || Response.error();
    }
  })());
});
