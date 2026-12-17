// Service worker for E&C Route Planner (the website and the Android app, which opens this site).
// Job: always open the newest version, so a change merged on GitHub shows up the next time the
// app opens, without reinstalling or clearing anything.
//  - The page (index.html) and its own files are downloaded fresh on every open, skipping the
//    phone's saved copy. The last downloaded copy is used only when there is no signal.
//  - When index.html asks (its requests carry ?rp-check, sent when the app comes back to the
//    screen) and the fresh page differs from the copy saved last time, the open app is told,
//    so it can offer a Refresh ("A new version of Route Planner is ready").
// Everything from other sites (Firebase, Google Maps, fonts) is left alone.
// Bumping CACHE_NAME also deletes the old cache.
const CACHE_NAME = 'ec-route-planner-v29';
const APP_FILES = ['', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon2.png'];
const scopePath = new URL(self.registration.scope).pathname;

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(key => key.startsWith('ec-route-planner-') && key !== CACHE_NAME).map(key => caches.delete(key)))
        ).then(() => self.clients.claim())
    );
});

// The page is saved under one name whether it was opened as /routeplanner/ or /routeplanner/index.html.
function cacheKeyFor(url) {
    const file = url.pathname.slice(scopePath.length);
    return url.origin + scopePath + (file === '' ? 'index.html' : file);
}

function save(cacheKey, response, notify) {
    return caches.open(CACHE_NAME).then(cache =>
        cache.match(cacheKey).then(saved => {
            const isText = !/^image\//.test(response.headers.get('Content-Type') || '');
            const changed = saved && isText
                ? Promise.all([saved.text(), response.clone().text()]).then(([a, b]) => a !== b)
                : Promise.resolve(false);
            return changed.then(isNew => cache.put(cacheKey, response).then(() => {
                if (!isNew || !notify) return;
                return self.clients.matchAll({ type: 'window' })
                    .then(clients => clients.forEach(client => client.postMessage({ type: 'rp-page-updated' })));
            }));
        })
    );
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;
    if (!APP_FILES.includes(url.pathname.slice(scopePath.length))) return;

    const cacheKey = cacheKeyFor(url);
    event.respondWith(
        // 'no-cache' asks GitHub every time; an unchanged file costs only a tiny "not changed" answer.
        fetch(request, { cache: 'no-cache' })
            .then(response => {
                if (response && response.ok && !response.redirected) {
                    event.waitUntil(save(cacheKey, response.clone(), url.searchParams.has('rp-check')).catch(() => {}));
                }
                return response;
            })
            .catch(() => caches.match(cacheKey).then(hit => hit || Response.error()))
    );
});
