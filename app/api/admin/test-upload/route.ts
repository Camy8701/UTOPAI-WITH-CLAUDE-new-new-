import { NextRequest, NextResponse } from 'next/server'
import { uploadFile } from '@/lib/firebase-admin'

export async function POST(request: NextRequest) {
  try {
    console.log('🧪 Test upload endpoint called')
    
    // Check if user is authenticated (session cookie)
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: 'Admin authentication required' },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const path = formData.get('path') as string || 'test-uploads'
    const userId = formData.get('userId') as string

    console.log('📋 Upload test details:', {
      hasFile: !!file,
      fileName: file?.name,
      fileSize: file?.size,
      fileType: file?.type,
      path: path,
      userId: userId
    })

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      )
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID required' },
        { status: 400 }
      )
    }

    try {
      const downloadURL = await uploadFile(file, path, userId)
      
      console.log('✅ Test upload successful:', downloadURL)
      
      return NextResponse.json({
        success: true,
        message: 'File uploaded successfully',
        downloadURL: downloadURL,
        fileDetails: {
          name: file.name,
          size: file.size,
          type: file.type,
          path: path
        }
      })
    } catch (uploadError: any) {
      console.error('❌ Upload test failed:', uploadError)
      
      return NextResponse.json({
        success: false,
        error: uploadError.message || 'Upload failed',
        details: {
          errorCode: uploadError.code,
          fileName: file.name,
          fileSize: file.size,
          path: path
        }
      }, { status: 500 })
    }

  } catch (error: any) {
    console.error('🚨 Test upload endpoint error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: 'Upload test endpoint',
    usage: 'POST with form-data containing file, path, and userId'
  })
}