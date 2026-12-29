// Shows Kredo's notifications and opens the right page when one is tapped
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
