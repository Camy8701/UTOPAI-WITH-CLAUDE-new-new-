import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { AdminUser } from '@/types'

// TODO: Implement proper Firebase Admin Auth
// Currently disabled due to missing Firebase Admin SDK setup
const adminAuth = null;
const getAdminUser = async (uid: string): Promise<AdminUser | null> => {
  console.warn('Admin authentication not implemented');
  return null;
};

/**
 * Verify admin session from HTTP-only cookie
 * Returns admin user if valid, null if invalid
 */
export async function verifyAdminSession(): Promise<AdminUser | null> {
  try {
    if (!adminAuth) {
      console.warn('Admin authentication not available')
      return null
    }

    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get('admin-session')?.value

    if (!sessionCookie) {
      return null
    }

    // Verify the session cookie
    const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true)
    
    // Get admin user data
    const adminUser = await getAdminUser(decodedClaims.uid)
    
    if (!adminUser || !adminUser.isActive) {
      console.warn(`Inactive admin session detected: ${decodedClaims.uid}`)
      return null
    }

    return adminUser

  } catch (error) {
    console.error('Admin session verification failed:', error)
    return null
  }
}

/**
 * Check if admin has specific permission
 */
export function hasAdminPermission(admin: AdminUser, permission: string): boolean {
  // Super admin has all permissions
  if (admin.role === 'super_admin') {
    return true
  }
  
  // Check for wildcard permissions
  const wildcardPermissions = admin.permissions.filter(p => p.endsWith('.*'))
  for (const wildcardPerm of wildcardPermissions) {
    const prefix = wildcardPerm.slice(0, -2) // Remove .*
    if (permission.startsWith(prefix + '.')) {
      return true
    }
  }
  
  // Check exact permission match
  return admin.permissions.includes(permission)
}

/**
 * Middleware to protect admin API routes
 */
export async function requireAdminAuth(
  requiredPermission?: string
): Promise<{ admin: AdminUser } | { error: string; status: number }> {
  
  const admin = await verifyAdminSession()
  
  if (!admin) {
    return {
      error: 'Unauthorized: Admin authentication required',
      status: 401
    }
  }

  // Check specific permission if required
  if (requiredPermission && !hasAdminPermission(admin, requiredPermission)) {
    return {
      error: `Forbidden: Missing required permission: ${requiredPermission}`,
      status: 403
    }
  }

  return { admin }
}

/**
 * Get admin session for client-side components (server-side only)
 */
export async function getServerSideAdminSession(): Promise<{
  isAdmin: boolean
  admin: AdminUser | null
}> {
  const admin = await verifyAdminSession()
  return {
    isAdmin: !!admin,
    admin
  }
}