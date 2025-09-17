// firebase-config.js
window.firebaseConfig = {
  apiKey: "AIzaSyC9vOHaadiyiRIUUlyofT1ZA8ROAdXgbxY",
  authDomain: "quizz-9ba7b.firebaseapp.com",
  projectId: "quizz-9ba7b",
  storageBucket: "quizz-9ba7b.appspot.com",
  messagingSenderId: "991808839830",
  appId: "1:991808839830:web:39b6fb0b0ce17ea837e2b7",
  measurementId: "G-JS2ZRYCBPE"
};

console.log("-> loading firebase-config.js, typeof firebase =", typeof firebase);

if (typeof firebase === "undefined") {
  console.error("Firebase SDK غير محمّل (firebase undefined). تأكد من وجود سكربت firebase-app-compat.js في <head> وبنفس المسار.");
} else {
  try {
    if (!firebase.apps || !firebase.apps.length) {
      firebase.initializeApp(window.firebaseConfig);
      console.log("Firebase initialized (initializeApp called).");
    } else {
      console.log("Firebase already initialized (firebase.apps.length =", firebase.apps.length + ").");
    }
    try {
      if (firebase.firestore) { window.db = firebase.firestore(); }
      if (firebase.auth) { window.auth = firebase.auth(); }
      if (firebase.storage) { window.storage = firebase.storage(); }
      if (window.auth && window.auth.setPersistence) {
        window.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function(){});
      }
      console.log("window.db and window.auth set:", !!window.db, !!window.auth);
    } catch (e) {
      console.error("Failed to set db/auth/storage:", e && e.message ? e.message : e);
    }
  } catch (e) {
    console.error("Firebase initializeApp error:", e && e.message ? e.message : e);
  }
}
