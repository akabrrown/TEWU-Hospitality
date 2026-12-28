/* Tewu Hospitality Web Push Service Worker */

function safeTargetUrl(rawUrl) {
  try {
    const parsed = new URL(typeof rawUrl === "string" ? rawUrl : "/student/apply", self.location.origin);
    if (parsed.origin !== self.location.origin) {
      return `${self.location.origin}/student/apply`;
    }
    return parsed.href;
  } catch {
    return `${self.location.origin}/student/apply`;
  }
}

self.addEventListener("push", (event) => {
  let data = {
    title: "Tewu Hospitality",
    body: "There is an update on your room quote request.",
    url: "/student/apply",
    tag: "tewu-quote-update",
  };

  try {
    if (event.data) {
      const incoming = event.data.json();
      if (incoming && typeof incoming === "object") {
        data = {
          title: typeof incoming.title === "string" ? incoming.title : data.title,
          body: typeof incoming.body === "string" ? incoming.body : data.body,
          url: safeTargetUrl(incoming.url),
          tag: typeof incoming.tag === "string" ? incoming.tag : data.tag,
        };
      }
    }
  } catch {
    // Fallback to default notification copy if payload is plain text or malformed
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon.svg",
      badge: "/icon.svg",
      tag: data.tag,
      renotify: true,
      data: { url: safeTargetUrl(data.url) },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = safeTargetUrl(event.notification?.data?.url);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client && client.url.startsWith(self.location.origin)) {
          if ("navigate" in client) {
            return client.navigate(targetUrl).then((navigated) => (navigated ? navigated.focus() : client.focus()));
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
