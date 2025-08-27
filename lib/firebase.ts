import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

// Check if Firebase is properly configured
const isFirebaseConfigured = () => {
  return !!(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET &&
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('AIza') // Check for real API key
  )
}

// Firebase configuration with fallbacks
const firebaseConfig = isFirebaseConfigured() ? {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
} : {
  // Fallback configuration for development/demo
  apiKey: 'demo-api-key',
  authDomain: 'demo.firebaseapp.com',
  projectId: 'demo-project',
  storageBucket: 'demo-project.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:demo',
}

// Initialize Firebase with error handling
let app: any = null
let auth: any = null
let db: any = null
let storage: any = null

try {
  if (isFirebaseConfigured()) {
    console.log('🔥 Initializing Firebase with production config')
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
    storage = getStorage(app)
  } else {
    console.warn('⚠️  Firebase not configured. Running in demo mode.')
    // Initialize with demo config but don't export active services
    app = initializeApp(firebaseConfig)
    auth = null // Don't provide auth in demo mode
    db = null   // Don't provide db in demo mode  
    storage = null // Don't provide storage in demo mode
  }
} catch (error) {
  console.error('❌ Firebase initialization failed:', error)
  // Fallback to null services
  auth = null
  db = null
  storage = null
}

export { auth, db, storage }

// Development mode emulators (optional)
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
  // Uncomment these lines if you want to use Firebase emulators in development
  // try {
  //   connectAuthEmulator(auth, 'http://localhost:9099')
  //   connectFirestoreEmulator(db, 'localhost', 8080)
  // } catch (error) {
  //   console.log('Emulators already connected')
  // }
}

export default app