import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken, hasPermission, AdminUser } from '@/lib/firebase-server'

export interface AuthenticatedAdminRequest extends NextRequest {
  adminUser?: AdminUser
}

export async function withAdminAuth(
  handler: (req: AuthenticatedAdminRequest) => Promise<NextResponse>,
  requiredPermission?: string
) {
  return async (request: NextRequest) => {
    try {
      // Try to get token from cookie first (preferred for security)
      let token = request.cookies.get('admin-session')?.value
      
      // Fallback to Authorization header for API calls
      if (!token) {
        const authHeader = request.headers.get('authorization')
        token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined
      }
      
      if (!token) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401 }
        )
      }
      
      // Verify admin token
      const adminUser = await verifyAdminToken(token)
      
      if (!adminUser) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired token' },
          { status: 403 }
        )
      }
      
      // Check required permission if specified
      if (requiredPermission && !hasPermission(adminUser, requiredPermission)) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Insufficient permissions. Required: ${requiredPermission}` 
          },
          { status: 403 }
        )
      }
      
      // Add admin user to request
      const authenticatedRequest = request as AuthenticatedAdminRequest
      authenticatedRequest.adminUser = adminUser
      
      return await handler(authenticatedRequest)
      
    } catch (error) {
      console.error('Admin auth middleware error:', error)
      return NextResponse.json(
        { success: false, error: 'Authentication failed' },
        { status: 500 }
      )
    }
  }
}

// Utility function to check admin authentication in Server Components
export async function getAdminFromCookies(request: NextRequest): Promise<AdminUser | null> {
  try {
    const token = request.cookies.get('admin-session')?.value
    
    if (!token) {
      return null
    }
    
    return await verifyAdminToken(token)
  } catch (error) {
    console.error('Error getting admin from cookies:', error)
    return null
  }
}