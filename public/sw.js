const CACHE_NAME = 'intranet-v2-shell-v2';

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key)),
            ),
        ),
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') {
        return;
    }

    const url = new URL(event.request.url);

    // Do not intercept cross-origin requests (e.g. Vite dev server on :5173) or dev HMR paths.
    if (url.origin !== self.location.origin || url.pathname.startsWith('/@')) {
        return;
    }

    event.respondWith(
        fetch(event.request).catch(() =>
            new Response('Sin conexión con el servidor.', {
                status: 503,
                statusText: 'Service Unavailable',
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            }),
        ),
    );
});
