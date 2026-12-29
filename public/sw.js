// Keeps a friendly page ready for when there is no internet, and shows Kredo's notifications
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open("kredo-v1").then((c) => c.addAll(["/offline.html", "/icon-192.png"])))
  self.skipWaiting()
})

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

// Pages always come fresh from the internet. Private data is never stored on the device.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return
  event.respondWith(fetch(event.request).catch(() => caches.match("/offline.html")))
})

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {}
  event.waitUntil(
    self.registration.showNotification(data.title || "Kredo", {
      body: data.body || "",
      icon: "/icon-192.png",
      data: { url: data.url || "/alerts" },
    }),
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(clients.openWindow(event.notification.data.url))
})
