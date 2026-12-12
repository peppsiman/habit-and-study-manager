const scheduledTimerIds = new Map();

function clearAllScheduledTimers() {
  for (const timeoutId of scheduledTimerIds.values()) {
    clearTimeout(timeoutId);
  }
  scheduledTimerIds.clear();
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'CLEAR_TIMERS') {
    clearAllScheduledTimers();
    return;
  }

  if (data.type === 'SYNC_TIMERS' && Array.isArray(data.timers)) {
    clearAllScheduledTimers();
    const now = Date.now();

    for (const item of data.timers) {
      if (!item || typeof item.endsAt !== 'number' || !item.title || !item.body) continue;
      const delayMs = item.endsAt - now;
      if (delayMs <= 0) continue;

      const key = String(item.childKey || item.tag || item.title);
      const timeoutId = setTimeout(() => {
        scheduledTimerIds.delete(key);
        self.registration
          .showNotification(item.title, {
            body: item.body,
            tag: item.tag || `youtube-timer-alarm-${key}`,
            icon: '/favicon.png',
            badge: '/favicon-32x32.png',
            renotify: true,
            requireInteraction: true,
            vibrate: [300, 150, 300, 150, 400]
          })
          .catch(() => {
            // Notification permission may not be granted
          });
      }, delayMs);

      scheduledTimerIds.set(key, timeoutId);
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow('/');
        }
        return undefined;
      })
  );
});
