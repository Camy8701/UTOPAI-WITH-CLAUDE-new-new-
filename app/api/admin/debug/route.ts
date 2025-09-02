import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // Check environment variables
    const hasPrivateKey = !!process.env.FIREBASE_ADMIN_PRIVATE_KEY_BASE64
    const hasClientEmail = !!process.env.FIREBASE_ADMIN_CLIENT_EMAIL
    const hasProjectId = !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    
    console.log('🔍 Environment Check:')
    console.log('- FIREBASE_ADMIN_PRIVATE_KEY_BASE64:', hasPrivateKey ? 'Present' : 'Missing')
    console.log('- FIREBASE_ADMIN_CLIENT_EMAIL:', hasClientEmail ? 'Present' : 'Missing')
    console.log('- NEXT_PUBLIC_FIREBASE_PROJECT_ID:', hasProjectId ? 'Present' : 'Missing')
    
    if (hasClientEmail) {
      console.log('- Client Email:', process.env.FIREBASE_ADMIN_CLIENT_EMAIL)
    }
    
    // Try to initialize Firebase Admin SDK
    let adminSdkStatus = 'Not Initialized'
    try {
      const { adminAuth, adminDb } = await import('@/lib/firebase-server')
      if (adminAuth && adminDb) {
        adminSdkStatus = 'Initialized Successfully'
        console.log('✅ Firebase Admin SDK initialized')
      } else {
        adminSdkStatus = 'Failed to Initialize'
        console.log('❌ Firebase Admin SDK failed to initialize')
      }
    } catch (error) {
      adminSdkStatus = `Error: ${error.message}`
      console.log('❌ Firebase Admin SDK error:', error)
    }
    
    return NextResponse.json({
      status: 'debug',
      environment: {
        hasPrivateKey,
        hasClientEmail, 
        hasProjectId,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
      },
      adminSdk: adminSdkStatus,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Debug endpoint error:', error)
    return NextResponse.json({
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}