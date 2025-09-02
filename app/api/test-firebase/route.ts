import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // Simple environment variable check
    const vars = {
      hasBase64Key: !!process.env.FIREBASE_ADMIN_PRIVATE_KEY_BASE64,
      hasClientEmail: !!process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      hasProjectId: !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    }
    
    // Test Firebase Admin SDK
    let adminStatus = 'Unknown'
    try {
      // Import without causing errors
      const firebaseServer = await import('@/lib/firebase-server')
      if (firebaseServer.adminAuth && firebaseServer.adminDb) {
        adminStatus = 'SDK Initialized'
      } else {
        adminStatus = 'SDK Failed to Initialize'
      }
    } catch (error) {
      adminStatus = `SDK Error: ${error.message}`
    }
    
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      environment: vars,
      adminSDK: adminStatus
    })
    
  } catch (error) {
    return NextResponse.json({
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}