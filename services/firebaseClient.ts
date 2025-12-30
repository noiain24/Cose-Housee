
// services/firebaseClient.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyDwQymmsg72866zKjDUBv8pwYhERDvqAD4",
  authDomain: "coze-house.firebaseapp.com",
  projectId: "coze-house",
  storageBucket: "coze-house.firebasestorage.app",
  messagingSenderId: "1085528262146",
  appId: "1:1085528262146:web:acd650bcf27b15733d891b",
  measurementId: "G-2TRJFQMF50"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);

// Use initializeFirestore with experimentalForceLongPolling to fix connection issues
// commonly seen in restricted network environments or web containers.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const storage = getStorage(app);

export const isFirebaseConnected = () => !!app;
