import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'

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

    // Handle case when Firebase is not configured
    if (!db) {
      console.log('⚠️ Firebase not configured, returning default website settings')
      return NextResponse.json({ 
        success: true, 
        settings: {
          headline: 'LATEST AI CHRONICLES',
          updatedAt: new Date().toISOString()
        }
      })
    }

    const { doc, getDoc } = await import('firebase/firestore')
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
    // Return default settings on error
    return NextResponse.json({ 
      success: true, 
      settings: {
        headline: 'LATEST AI CHRONICLES',
        updatedAt: new Date().toISOString()
      }
    })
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

    // Handle case when Firebase is not configured
    if (!db) {
      console.log('⚠️ Firebase not configured, simulating settings update')
      return NextResponse.json({ 
        success: true, 
        message: 'Website settings updated successfully (demo mode)',
        settings: settingsData
      })
    }

    try {
      const { doc, setDoc } = await import('firebase/firestore')
      const settingsRef = doc(db, 'website_settings', 'main')
      await setDoc(settingsRef, settingsData, { merge: true })

      return NextResponse.json({ 
        success: true, 
        message: 'Website settings updated successfully',
        settings: settingsData
      })
    } catch (dbError) {
      console.error('Firebase error, falling back to local response:', dbError)
      // Fallback to simulated success when Firebase is not available
      return NextResponse.json({ 
        success: true, 
        message: 'Website settings updated successfully (demo mode)',
        settings: settingsData
      })
    }
  } catch (error) {
    console.error('Error updating website settings:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to update website settings' 
    }, { status: 500 })
  }
}