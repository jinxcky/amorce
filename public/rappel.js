// Reçoit le rappel quotidien. Le message est écrit ici : rien de personnel ne passe par le service de notification.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => e.waitUntil(self.registration.showNotification("Ta flamme t'attend", { body: "Cinq minutes ou un exercice, et la journée est validée.", icon: "/icone-192.png", badge: "/icone-192.png", tag: "rappel", lang: "fr" })));
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window" }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow("/#/base")))); });
