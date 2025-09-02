import { NextRequest, NextResponse } from 'next/server'
import { storage, auth, db } from '@/lib/firebase'

export async function GET(request: NextRequest) {
  try {
    // Check session cookie
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: 'Admin authentication required' },
        { status: 401 }
      )
    }

    const diagnostics = {
      timestamp: new Date().toISOString(),
      firebase: {
        storageInitialized: !!storage,
        authInitialized: !!auth,
        dbInitialized: !!db,
        storageBucket: storage?.app?.options?.storageBucket || 'Not available',
        projectId: storage?.app?.options?.projectId || 'Not available'
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hasFirebaseApiKey: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        hasStorageBucket: !!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        hasProjectId: !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        apiKeyPrefix: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.substring(0, 6) || 'undefined',
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
      },
      common_issues: [
        "Firebase Storage rules may be too restrictive",
        "User not properly authenticated",
        "Storage bucket not configured",
        "File size exceeds limits (10MB for images, 50MB for audio)",
        "Invalid file types"
      ],
      upload_requirements: {
        max_image_size: "10MB",
        max_audio_size: "50MB",
        supported_image_types: ["image/jpeg", "image/png", "image/gif", "image/webp"],
        supported_audio_types: ["audio/mp3", "audio/wav", "audio/m4a", "audio/aac", "audio/ogg"]
      }
    }

    return NextResponse.json({
      success: true,
      diagnostics
    })

  } catch (error: any) {
    console.error('Diagnostics error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        stack: error.stack
      },
      { status: 500 }
    )
  }
}