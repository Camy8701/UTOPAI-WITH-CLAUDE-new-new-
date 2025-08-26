import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken } from '@/lib/firebase-server'

export async function GET(request: NextRequest) {
  try {
    // Get token from cookie
    const token = request.cookies.get('admin-session')?.value
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'No session found' },
        { status: 401 }
      )
    }
    
    // Verify the token and get admin user
    const adminUser = await verifyAdminToken(token)
    
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired session' },
        { status: 403 }
      )
    }
    
    // Return admin user data (excluding sensitive info)
    return NextResponse.json({
      success: true,
      adminUser: {
        uid: adminUser.uid,
        email: adminUser.email,
        displayName: adminUser.displayName,
        role: adminUser.role,
        permissions: adminUser.permissions,
        lastLoginAt: adminUser.lastLoginAt,
      }
    })
    
  } catch (error) {
    console.error('Admin verification error:', error)
    return NextResponse.json(
      { success: false, error: 'Verification failed' },
      { status: 500 }
    )
  }
}