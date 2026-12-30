// Makes the app work without the internet. Online, it checks for a newer version of each file first.
const CACHE = 'pips-piano-v1';
const FILES = ["./","audio/A1.mp3","audio/A2.mp3","audio/A3.mp3","audio/A4.mp3","audio/A5.mp3","audio/C2.mp3","audio/C3.mp3","audio/C4.mp3","audio/C5.mp3","audio/C6.mp3","audio/Ds2.mp3","audio/Ds3.mp3","audio/Ds4.mp3","audio/Ds5.mp3","audio/Ds6.mp3","audio/Fs2.mp3","audio/Fs3.mp3","audio/Fs4.mp3","audio/Fs5.mp3","fonts/andika-latin-400-normal.woff2","fonts/andika-latin-700-normal.woff2","fonts/grandstander-latin-600-normal.woff2","fonts/grandstander-latin-800-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","index.html","js/app.js","js/art.js","js/audio.js","js/ear.js","js/glyphs.js","js/input.js","js/lessons.js","js/mic-worklet.js","js/music.js","js/songs.js","js/staff.js","js/stage.js","js/store.js","js/transcribe.js","manifest.webmanifest","style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pips-piano-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(e.request, { ignoreSearch: true });
    if (old && /\.(mp3|woff2|png)$/.test(u.pathname)) return old;
    const net = fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return net.catch(() => e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
    net.catch(() => { });
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(() => r(old), 2500))]);
  })());
});
