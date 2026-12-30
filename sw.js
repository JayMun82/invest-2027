// 2027 투자 원칙 Service Worker
// [중요] index.html 또는 정적 파일을 수정·재배포할 때마다 아래 CACHE_NAME 버전을 +1 올려 주세요 (예: v1 -> v2).
const CACHE_NAME = 'invest-2027-v3';

// 오프라인에서도 바로 열릴 정적 앱 셸만 캐시합니다. (개인 데이터/API 절대 캐시 금지)
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Firebase / Google Auth / 외부 API / 비GET 요청은 절대 캐시하지 않고 네트워크 직통 처리
function shouldBypassCache(url) {
  const host = url.hostname.toLowerCase();
  if (host.includes('firebaseio.com')) return true;
  if (host.includes('firebasedatabase.app')) return true;
  if (host.includes('googleapis.com')) return true;
  if (host.includes('gstatic.com')) return true;
  if (host.includes('googleusercontent.com')) return true;
  if (host.includes('firebaseapp.com')) return true;
  if (host.includes('cnn.com')) return true;
  if (host.includes('investing.com')) return true;
  if (host.includes('yahoo.com')) return true;
  if (url.origin !== self.location.origin) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (shouldBypassCache(url)) return;

  // HTML 내비게이션 요청: 네트워크 우선, 실패 시 캐시 폴백 (배포 즉시 최신 버전 반영)
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 기타 정적 앱 셸(manifest, 아이콘): 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      });
    })
  );
});
