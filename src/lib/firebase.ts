import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: FirebaseApp | undefined;
let db: Firestore | undefined;

export function getFirebase() {
  if (!firebaseConfigured) throw new Error("Firebase is not configured. See .env.local.example");
  if (!app) app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  if (!db) db = getFirestore(app);
  return { app, db, auth: getAuth(app) };
}

let authPromise: Promise<User> | null = null;

/** Anonymous sign-in: no names, no emails — just a random ID so the database can be secured. */
export function ensureSignedIn(): Promise<User> {
  const current = getFirebase().auth.currentUser;
  if (current) return Promise.resolve(current);
  if (authPromise) return authPromise;
  const { auth } = getFirebase();
  authPromise = new Promise<User>((resolve, reject) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (user) resolve(user);
      else signInAnonymously(auth).then(result => resolve(result.user)).catch(e => {
        authPromise = null;
        reject(e);
      });
    }, e => { authPromise = null; reject(e); });
  });
  const pending = authPromise;
  void pending.then(() => { if (authPromise === pending) authPromise = null; }, () => { if (authPromise === pending) authPromise = null; });
  return pending;
}
