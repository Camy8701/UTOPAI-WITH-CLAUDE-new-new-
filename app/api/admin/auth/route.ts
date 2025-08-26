import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken, updateAdminLastLogin } from '@/lib/firebase-server'

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json()
    
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'ID token required' },
        { status: 400 }
      )
    }
    
    // Verify the Firebase ID token and check admin privileges
    const adminUser = await verifyAdminToken(idToken)
    
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Admin access required' },
        { status: 403 }
      )
    }
    
    // Update last login time
    await updateAdminLastLogin(adminUser.uid)
    
    // Create response with admin user data (excluding sensitive info)
    const response = NextResponse.json({
      success: true,
      adminUser: {
        uid: adminUser.uid,
        email: adminUser.email,
        displayName: adminUser.displayName,
        role: adminUser.role,
        permissions: adminUser.permissions,
        lastLoginAt: new Date().toISOString(),
      }
    })
    
    // Set httpOnly cookie for subsequent requests
    response.cookies.set('admin-session', idToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/admin'
    })
    
    return response
    
  } catch (error) {
    console.error('Admin auth error:', error)
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Clear the admin session cookie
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