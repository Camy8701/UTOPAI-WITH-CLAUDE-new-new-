import { NextRequest, NextResponse } from 'next/server'
import { createAdminUser, getAdminUser } from '@/lib/firebase-server'
import { adminAuth } from '@/lib/firebase-server'

// This is a one-time setup endpoint to create the first admin user
// It should be secured or removed in production
export async function POST(request: NextRequest) {
  try {
    const { email, password, displayName } = await request.json()
    
    if (!email || !password || !displayName) {
      return NextResponse.json(
        { success: false, error: 'Email, password, and display name required' },
        { status: 400 }
      )
    }
    
    // Create Firebase Auth user
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName,
      emailVerified: true
    })
    
    // Create admin record in Firestore
    await createAdminUser(userRecord.uid, email, displayName, 'super_admin')
    
    return NextResponse.json({
      success: true,
      message: 'Admin user created successfully',
      uid: userRecord.uid
    })
    
  } catch (error: any) {
    console.error('Admin setup error:', error)
    
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { success: false, error: 'Failed to create admin user' },
      { status: 500 }
    )
  }
}

// Check if any admin users exist
export async function GET(request: NextRequest) {
  try {
    // This is a simple check - in production you'd want more sophisticated logic
    const adminsList = await adminAuth.listUsers(1)
    const hasAdmins = adminsList.users.length > 0
    
    return NextResponse.json({
      success: true,
      hasAdmins,
      message: hasAdmins ? 'Admin users exist' : 'No admin users found'
    })
    
  } catch (error) {
    console.error('Admin check error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to check admin status' },
      { status: 500 }
    )
  }
}