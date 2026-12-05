/* ไฟล์ช่วยจำหน้าเว็บไว้ในเครื่อง: เปิดเร็วขึ้น และเปิดได้แม้สัญญาณไม่ดี
 * - หน้าเว็บของระบบ (index.html, flex-lux.js): ใช้ของใหม่จากเน็ตก่อน ถ้าไม่มีสัญญาณใช้ที่จำไว้
 * - ไลบรารีจากภายนอก (ตัวอักษร ไอคอน ฯลฯ): ใช้ที่จำไว้ทันที แล้วอัปเดตเบื้องหลัง
 * - ไม่จำข้อมูลจาก Apps Script (ข้อมูลเวรจำไว้ในหน้าเว็บอยู่แล้ว)
 */
const CACHE = 'supv-shell-v1';
const SHELL = ['./', './index.html', './flex-lux.js'];
const LIB_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'static.line-scdn.net', 'aomaree12.github.io'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('supv-shell-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // หน้าเว็บของระบบเอง: เน็ตก่อน (ได้เวอร์ชันล่าสุดเสมอเมื่อมีสัญญาณ)
  if (url.origin === self.location.origin) {
    if (/\/sw\.js$/.test(url.pathname)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req.mode === 'navigate' ? './index.html' : req, res.clone());
        return res;
      } catch (e) {
        const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
        if (hit) return hit;
        throw e;
      }
    })());
    return;
  }

  // ไลบรารีภายนอก: ใช้ที่จำไว้ทันที แล้วอัปเดตเบื้องหลัง
  if (LIB_HOSTS.indexOf(url.hostname) > -1) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    })());
  }
});
