import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyCetdmchWNaLTpCKV8z_2myll1oSoSWGNA",
  authDomain: "tution-50fb4.firebaseapp.com",
  projectId: "tution-50fb4",
  storageBucket: "tution-50fb4.firebasestorage.app",
  messagingSenderId: "821200022704",
  appId: "1:821200022704:web:6f41d0753c421dcf5a1f75",
  measurementId: "G-RJ0FDH2JJB"
};

const app = initializeApp(firebaseConfig);
const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;

let messaging = null;
try {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    messaging = getMessaging(app);
  }
} catch (err) {
  console.warn("Firebase Messaging not supported in this browser:", err);
}

export const getNotificationPermission = () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
};

export const requestForToken = async ({ askPermission = false } = {}) => {
  try {
    if (!messaging || typeof window === "undefined" || !("Notification" in window)) {
      return null;
    }

    let permission = Notification.permission;
    if (permission === "default" && askPermission) {
      permission = await Notification.requestPermission();
    }
    if (permission !== "granted") {
      return null;
    }

    // Explicitly register our Firebase service worker for reliable mobile PWA delivery
    let serviceWorkerRegistration;
    if ("serviceWorker" in navigator) {
      serviceWorkerRegistration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
      );
    }

    const vapidKey =
      import.meta.env.VITE_FIREBASE_VAPID_KEY ||
      "BBAelUeIDSC1EU-sbPvTVn0gr87K5VJNyxHQzI5x9hiSKMEI-4fzF5_cWBQzb6OeZJ41HwNTm2VQI7qgx9yGNg0";
    const tokenOptions = {
      ...(vapidKey ? { vapidKey } : {}),
      ...(serviceWorkerRegistration ? { serviceWorkerRegistration } : {}),
    };

    const currentToken = await getToken(messaging, tokenOptions);
    if (currentToken) {
      return currentToken;
    }
    return null;
  } catch (err) {
    console.log("An error occurred while retrieving FCM token:", err);
    return null;
  }
};

export const subscribeToMessages = (callback) => {
  if (!messaging) return () => {};
  return onMessage(messaging, callback);
};

export const onMessageListener = () =>
  new Promise((resolve) => {
    if (!messaging) return;
    onMessage(messaging, (payload) => {
      resolve(payload);
    });
  });

export default app;
