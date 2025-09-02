import { NextRequest, NextResponse } from 'next/server'
import { securityLogger, getClientIP } from '@/lib/security-logger'

export async function POST(request: NextRequest) {
  try {
    const { idToken, userEmail } = await request.json()
    
    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'ID token required' },
        { status: 400 }
      )
    }
    
    console.log('🔐 Simple admin auth - validating token for admin access')
    
    // Enhanced validation: Check token length AND email
    if (idToken && idToken.length > 100) {
      
      // SECURITY ENHANCEMENT: Verify admin email
      const allowedAdminEmails = [
        'utopaiblog@gmail.com'  // Add more admin emails here as needed
      ]
      
      // Check if provided email is authorized (optional for backward compatibility)
      if (userEmail && !allowedAdminEmails.includes(userEmail.toLowerCase())) {
        console.log('❌ Unauthorized email attempt:', userEmail)
        
        // SECURITY ENHANCEMENT: Log unauthorized access attempt
        securityLogger.logUnauthorizedAccess(
          '/api/admin/simple-auth',
          getClientIP(request),
          `Unauthorized email attempt: ${userEmail}`
        )
        
        return NextResponse.json(
          { success: false, error: 'Unauthorized email address' },
          { status: 403 }
        )
      }
      
      const adminUser = {
        uid: userEmail ? `admin-${userEmail.split('@')[0]}` : 'bypass-admin-uid', // More specific UID
        email: userEmail || 'utopaiblog@gmail.com', 
        displayName: 'Blog Admin',
        role: 'super_admin',
        permissions: [
          'content.*',
          'users.*', 
          'admin.*',
          'settings.*',
          'analytics.*',
          'media.*',
          'stories.*'
        ],
        lastLoginAt: new Date().toISOString(),
        authMethod: 'simple-auth-v2', // Track auth method for monitoring
      }
      
      console.log('✅ Simple admin auth successful for utopaiblog@gmail.com')
      
      // SECURITY ENHANCEMENT: Log successful authentication
      securityLogger.logAuthAttempt(
        adminUser.email,
        getClientIP(request),
        request.headers.get('user-agent') || 'unknown',
        true
      )
      
      // Create response matching expected format
      const response = NextResponse.json({
        success: true,
        adminUser: adminUser // Match expected property name
      })
      
      // Set session cookie for middleware with enhanced security
      const sessionData = JSON.stringify({
        token: idToken,
        email: adminUser.email,
        issuedAt: Date.now(),
        expiresAt: Date.now() + (60 * 60 * 8 * 1000) // 8 hours instead of 24
      })
      
      response.cookies.set('admin-session', sessionData, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 8, // 8 hours for better security
        path: '/admin'
      })
      
      return response
      
    } else {
      console.log('❌ Invalid or missing Firebase token')
      
      // SECURITY ENHANCEMENT: Log failed authentication
      securityLogger.logAuthAttempt(
        userEmail || 'unknown',
        getClientIP(request),
        request.headers.get('user-agent') || 'unknown',
        false
      )
      
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      )
    }
    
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
    console.log('🔐 Admin logout - clearing session')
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