self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  const { title, body, kind } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      lang: 'ko',
      icon: '/icon-192.png',
      badge: '/badge.png',
      tag: 'turn',
      renotify: true,
      requireInteraction: kind === 'called',
      vibrate: kind === 'called' ? [300, 150, 300, 150, 600] : [200],
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find(({ url }) => new URL(url).pathname === '/');
      return open ? open.focus() : self.clients.openWindow('/');
    }),
  );
});
