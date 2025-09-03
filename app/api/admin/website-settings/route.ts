import { NextRequest, NextResponse } from 'next/server'
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore'
import { initializeApp, getApps } from 'firebase/app'

// Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

// Initialize Firebase
if (!getApps().length) {
  initializeApp(firebaseConfig)
}

const db = getFirestore()

interface WebsiteSettings {
  headline: string
  updatedAt: string
}

export async function GET(request: NextRequest) {
  try {
    // Basic admin authentication check
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const settingsRef = doc(db, 'website_settings', 'main')
    const settingsSnap = await getDoc(settingsRef)
    
    if (settingsSnap.exists()) {
      return NextResponse.json({ 
        success: true, 
        settings: settingsSnap.data() 
      })
    } else {
      // Return default settings
      return NextResponse.json({ 
        success: true, 
        settings: {
          headline: 'LATEST AI CHRONICLES',
          updatedAt: new Date().toISOString()
        }
      })
    }
  } catch (error) {
    console.error('Error fetching website settings:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to fetch website settings' 
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Basic admin authentication check
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { headline } = body

    if (!headline || typeof headline !== 'string') {
      return NextResponse.json({ 
        success: false, 
        error: 'Invalid headline provided' 
      }, { status: 400 })
    }

    const settingsData: WebsiteSettings = {
      headline: headline.trim(),
      updatedAt: new Date().toISOString()
    }

    const settingsRef = doc(db, 'website_settings', 'main')
    await setDoc(settingsRef, settingsData, { merge: true })

    return NextResponse.json({ 
      success: true, 
      message: 'Website settings updated successfully',
      settings: settingsData
    })
  } catch (error) {
    console.error('Error updating website settings:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to update website settings' 
    }, { status: 500 })
  }
}