/* ================================
   NEXORA ENGINE SERVICE WORKER
   Supports: PWA Installation + Push Notifications
================================ */

const CACHE_NAME = 'nexora-v2';

/*
 ⚠️ IMPORTANT:
 - We do NOT cache '/' (index.html / landing page)
 - Only app-related pages are cached
*/
const ASSETS_TO_CACHE = [
    '/join.html',
    '/register.html',
    '/login.html',
    '/vcf.html',
    '/asset/logo.jpg'
];

/* ================================
   1. PWA INSTALLATION & CACHING
================================ */
self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('NexOra Engine: Caching core app assets');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

/* ================================
   2. ACTIVATE & CLEAN OLD CACHES
================================ */
self.addEventListener('activate', (event) => {
    console.log('NexOra Engine: Service Worker Activated');

    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    // This deletes 'nexora-v1' when 'nexora-v2' is activated
                    if (cache !== CACHE_NAME) {
                        console.log('NexOra Engine: Clearing old cache:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );

    self.clients.claim();
});

/* ================================
   3. NETWORK STRATEGY
   - HTML: Network first (always fresh UI)
   - Assets: Cache first (fast)
================================ */
self.addEventListener('fetch', (event) => {
    const request = event.request;

    // Only handle GET requests (prevents errors with POST/Join requests)
    if (request.method !== 'GET') return;

    // HTML pages → Network first
    // If user is online, get fresh data. If offline, show cached version.
    if (request.headers.get('accept') && request.headers.get('accept').includes('text/html')) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    // Other assets (CSS, JS, Logos) → Cache first
    event.respondWith(
        caches.match(request).then((cached) => {
            return cached || fetch(request).then((response) => {
                const responseClone = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(request, responseClone);
                });
                return response;
            });
        })
    );
});

/* ================================
   4. PUSH NOTIFICATIONS
================================ */
self.addEventListener('push', function (event) {
    if (!event.data) return;

    // Wrap in try-catch to prevent worker crash if data is not JSON
    try {
        const data = event.data.json();

        const options = {
            body: data.body,
            icon: '/asset/logo.jpg',
            badge: '/asset/logo.jpg',
            vibrate: [100, 50, 100],
            data: {
                url: data.data?.url || '/vcf.html'
            },
            actions: [
                { action: 'open', title: '📥 View & Download' },
                { action: 'close', title: 'Dismiss' }
            ]
        };

        event.waitUntil(
            self.registration.showNotification(data.title, options)
        );
    } catch (err) {
        console.error("Push Error:", err);
    }
});

/* ================================
   5. NOTIFICATION CLICK HANDLING
================================ */
self.addEventListener('notificationclick', function (event) {
    event.notification.close();

    const targetUrl = event.notification.data?.url || '/join.html';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((windowClients) => {
                // Focus existing window if open
                for (let i = 0; i < windowClients.length; i++) {
                    const client = windowClients[i];
                    if (client.url.includes(targetUrl) && 'focus' in client) {
                        return client.focus();
                    }
                }
                // Otherwise open new window
                if (clients.openWindow) {
                    return clients.openWindow(targetUrl);
                }
            })
    );
});
