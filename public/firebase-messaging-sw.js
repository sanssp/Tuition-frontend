importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyCetdmchWNaLTpCKV8z_2myll1oSoSWGNA",
  authDomain: "tution-50fb4.firebaseapp.com",
  projectId: "tution-50fb4",
  storageBucket: "tution-50fb4.firebasestorage.app",
  messagingSenderId: "821200022704",
  appId: "1:821200022704:web:6f41d0753c421dcf5a1f75",
  measurementId: "G-RJ0FDH2JJB"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    payload?.notification?.title ||
    payload?.data?.title ||
    'Setupclass Reminder';

  const notificationOptions = {
    body:
      payload?.notification?.body ||
      payload?.data?.body ||
      'You have a new update.',
    icon: '/setupclass.png',
    badge: '/setupclass.png',
    vibrate: [200, 100, 200],
    data: {
      url: payload?.data?.url || '/notifications',
    },
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/notifications';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          if ('navigate' in client) client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
