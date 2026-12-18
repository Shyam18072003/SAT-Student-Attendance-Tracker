import { initializeApp } from 'firebase/app';
// Naya import: browserLocalPersistence add kiya gaya hai
import { initializeAuth, getReactNativePersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Naya import: Platform check karne ke liye
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyCldrwhEaeW7G8K2pHFwWNJhb9b32TsoXw",
  authDomain: "attendance-tracker-pro-90f96.firebaseapp.com",
  projectId: "attendance-tracker-pro-90f96",
  storageBucket: "attendance-tracker-pro-90f96.firebasestorage.app",
  messagingSenderId: "512052965768",
  appId: "1:512052965768:web:1cc446a9842110da2c4a3d",
  measurementId: "G-9J6JGG4R34"
};

const app = initializeApp(firebaseConfig);

// Yahan humne Condition laga di hai (Web ke liye alag, Mobile ke liye alag)
const auth = initializeAuth(app, {
  persistence: Platform.OS === 'web'
    ? browserLocalPersistence
    : getReactNativePersistence(AsyncStorage)
});

const db = getFirestore(app);

export { auth, db, app };