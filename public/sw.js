/* CineTrack service worker: bağlantı yokken çevrimdışı sayfası ve bildirime tıklama.
   Zamanlama burada yapılmaz: tarayıcı boşta kalan işçiyi kapatır, setTimeout kaybolur (bkz. lib/notifications.ts). */
const CACHE = 'cinetrack-v3';
const OFFLINE = '/offline.html';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.add(new Request(OFFLINE, { cache: 'reload' })))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.mode !== 'navigate') return;
    event.respondWith(
        fetch(event.request).catch(async () => (await caches.match(OFFLINE)) || Response.error())
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
            const same = windows.find((w) => w.url === target);
            if (same) return same.focus();
            const any = windows[0];
            if (any) {
                await any.focus();
                return any.navigate(target).catch(() => self.clients.openWindow(target));
            }
            return self.clients.openWindow(target);
        })
    );
});
