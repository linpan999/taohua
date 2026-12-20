// 离线缓存:第一次联网打开时把全部文件存到设备,之后优先用本机文件。
// 更新应用时改一下 VERSION,再重新上传全部文件。
const VERSION = "2026-12-19-10", CACHE = "taohua-" + VERSION, PRE = "taohua-";
const FILES = ["./", "index.html", "solo.js", "catalog.js", "engine.js", "ocr.js", "app.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "tesseract.min.js", "worker.min.js", "tesseract-core-lstm.wasm.js", "eng.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(PRE) && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith("/catalog.js")) { // 公开规则:联网时先取新的
    e.respondWith(caches.open(CACHE).then(async c => { const old = await c.match("catalog.js"), get = fetch(new Request(u.href, { cache: "no-cache" })).then(r => { if (!r.ok) throw 0; c.put("catalog.js", r.clone()); return r; }); return old ? Promise.race([get.catch(() => old), new Promise(r => setTimeout(() => r(old.clone()), 2500))]) : get; })); return;
  }
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
