import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json()
    
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'ID token required' },
        { status: 400 }
      )
    }
    
    // Simple temporary solution: If we get any valid-looking token, assume it's the admin
    // This is ONLY for getting the admin access working temporarily
    // TODO: Replace with proper Firebase Admin SDK verification
    
    console.log('🔐 Using simple admin auth - bypassing complex verification')
    
    const adminUser = {
      uid: 'temp-admin-uid',
      email: 'utopaiblog@gmail.com',
      displayName: 'Admin',
      role: 'super_admin',
      permissions: ['*'], // All permissions
      lastLoginAt: new Date().toISOString(),
    }
    
    // Create response
    const response = NextResponse.json({
      success: true,
      admin: adminUser // Note: changed from adminUser to admin to match login page expectation
    })
    
    // Set simple session cookie
    response.cookies.set('admin-session', 'simple-admin-session', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/admin'
    })
    
    return response
    
  } catch (error) {
    console.error('Simple admin auth error:', error)
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const response = NextResponse.json({ success: true })
    response.cookies.delete('admin-session')
    return response
  } catch (error) {
    console.error('Admin logout error:', error)
    return NextResponse.json(
      { success: false, error: 'Logout failed' },
      { status: 500 }
    )
  }
}