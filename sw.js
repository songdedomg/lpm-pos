const CACHE_NAME = 'lpm-pro-sales-v2';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];

// 1. ตอนติดตั้งแอป (Install) - บังคับให้โหลดไฟล์หน้าเว็บหลักเก็บไว้ในเครื่องมือถือเลย
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 2. ตอนล้างขยะ (Activate) - ถ้ามีการอัปเดตโค้ดเวอร์ชันใหม่ ให้ลบแคชตัวเก่าทิ้ง
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. ระบบดึงข้อมูล (Fetch) - "เน็ตมาก่อน ถ้าเน็ตตายให้ดึงจากเครื่อง"
self.addEventListener('fetch', (e) => {
  // 🛑 กฎเหล็ก: ข้ามการแคชข้อมูลจาก Supabase (เพื่อไม่ให้ยอดขายหรือสต็อกเพี้ยน)
  if (e.request.url.includes('supabase.co')) {
      return;
  }

  e.respondWith(
    fetch(e.request)
      .then((networkResponse) => {
        // ✅ ถ้ามีเน็ต: ให้โหลดของใหม่ และแอบก๊อปปี้เก็บลงความจำเครื่อง (Cache) ไว้ใช้ยามฉุกเฉิน
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, networkResponse.clone());
          return networkResponse;
        });
      })
      .catch(() => {
        // ❌ ถ้าเน็ตหลุด (หรือเน็ตช้าจน Timeout): ให้งัดหน้าเว็บจากในเครื่องมาโชว์แทน (หน้าจะไม่ดำ)
        return caches.match(e.request);
      })
  );
});