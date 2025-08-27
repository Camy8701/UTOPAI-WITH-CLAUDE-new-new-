import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

// Check if Firebase is properly configured
const isFirebaseConfigured = () => {
  const hasAllVars = !!(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET &&
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  )
  
  const hasValidApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.includes('AIza')
  
  // Debug logging for troubleshooting
  if (typeof window !== 'undefined') {
    console.log('🔍 Firebase Environment Variables Check:', {
      hasApiKey: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      apiKeyPrefix: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.substring(0, 6) || 'undefined',
      apiKeyFull: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, // Full key for debugging restrictions
      hasAuthDomain: !!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      hasProjectId: !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      hasStorageBucket: !!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      hasMessagingSenderId: !!process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      hasAppId: !!process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      hasValidApiKey,
      allVariablesPresent: hasAllVars,
      currentDomain: window.location.hostname
    })
  }
  
  return hasAllVars && hasValidApiKey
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
    console.log('🔑 API Key (first 10 chars):', process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.substring(0, 10))
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
    storage = getStorage(app)
    console.log('✅ Firebase initialized successfully')
  } else {
    console.warn('⚠️  Firebase not properly configured. Missing or invalid environment variables.')
    console.warn('🚫 Authentication will not work without proper Firebase configuration.')
    // Don't initialize Firebase at all if config is invalid
    app = null
    auth = null
    db = null  
    storage = null
  }
} catch (error) {
  console.error('❌ Firebase initialization failed:', error)
  // Fallback to null services
  app = null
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