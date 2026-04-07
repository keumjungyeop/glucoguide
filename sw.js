// sw.js — GlucoGuide Service Worker
// 오프라인 캐싱: 앱 셸(HTML/CSS/JS) 전체를 캐시에 저장

const CACHE_NAME = 'glucoguide-v1';

const CACHE_URLS = [
  './',
  './index.html',
  './css/app.css',
  './js/pwa_backend.js',
  './js/charts.js',
  './js/i18n.js',
  './js/ui.js',
  './js/app.js',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/chart.js@4',
  'https://fonts.googleapis.com/css2?family=Pretendard:wght@400;500;600;700;800;900&display=swap',
];

// 설치: 앱 셸 캐싱
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // CDN 리소스는 실패해도 설치 계속 진행
      return Promise.allSettled(
        CACHE_URLS.map(url => cache.add(url).catch(() => {}))
      );
    }).then(() => self.skipWaiting())
  );
});

// 활성화: 이전 캐시 삭제
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 패치: 캐시 우선, 실패 시 네트워크
self.addEventListener('fetch', (e) => {
  // POST 요청이나 chrome-extension 무시
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith('http')) return;

  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((response) => {
        // 유효한 응답만 캐시에 추가
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        // 오프라인 + 캐시 없음 → index.html 폴백
        if (e.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
