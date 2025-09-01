import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Securely decode Base64 encoded private key
function getPrivateKey(): string | undefined {
  const base64Key = process.env.FIREBASE_ADMIN_PRIVATE_KEY_BASE64
  const rawKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY
  
  if (base64Key) {
    try {
      // Decode from Base64 for secure storage
      return Buffer.from(base64Key, 'base64').toString('utf-8')
    } catch (error) {
      console.error('Failed to decode Base64 private key:', error)
      return undefined
    }
  }
  
  // Fallback to raw key (deprecated, less secure)
  if (rawKey && !rawKey.includes('PLACEHOLDER')) {
    console.warn('⚠️  Using raw private key - consider migrating to Base64 encoded storage')
    return rawKey.replace(/\\n/g, '\n')
  }
  
  return undefined
}

// Initialize Firebase Admin SDK with secure key handling
const adminConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  privateKey: getPrivateKey(),
  clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
}

// Check if we have valid admin credentials
const hasValidAdminCredentials = () => {
  const privateKey = getPrivateKey()
  return !!(
    privateKey &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    privateKey.includes('BEGIN PRIVATE KEY') &&
    !privateKey.includes('PLACEHOLDER')
  )
}

// Initialize admin app only if we have valid credentials
let adminApp: any = null
let adminAuth: any = null
let adminDb: any = null

if (hasValidAdminCredentials()) {
  try {
    adminApp = getApps().length === 0 
      ? initializeApp({
          credential: cert(adminConfig),
          projectId: adminConfig.projectId,
        })
      : getApps()[0]

    adminAuth = getAuth(adminApp)
    adminDb = getFirestore(adminApp)
  } catch (error) {
    console.warn('Failed to initialize Firebase Admin SDK:', error)
  }
} else {
  console.warn('Firebase Admin SDK not initialized - missing valid credentials')
}

export { adminAuth, adminDb }

// Admin role and permissions system
export type AdminRole = 'super_admin' | 'admin' | 'editor' | 'moderator'

export interface AdminUser {
  uid: string
  email: string
  displayName: string
  role: AdminRole
  permissions: string[]
  isActive: boolean
  createdAt: string
  lastLoginAt?: string
}

export const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  super_admin: [
    'content.*',
    'users.*',
    'admin.*',
    'settings.*',
    'analytics.*',
    'media.*',
    'stories.*',
  ],
  admin: [
    'content.create',
    'content.edit',
    'content.delete',
    'content.publish',
    'content.moderate',
    'users.view',
    'users.edit',
    'users.ban',
    'admin.view',
    'admin.create',
    'admin.edit',
    'settings.view',
    'settings.edit',
    'analytics.view',
    'analytics.export',
    'media.*',
    'stories.*',
  ],
  editor: [
    'content.create',
    'content.edit',
    'content.publish',
    'content.moderate',
    'users.view',
    'analytics.view',
    'media.upload',
    'media.manage',
    'stories.*',
  ],
  moderator: [
    'content.moderate',
    'users.view',
    'users.ban',
    'analytics.view',
    'media.upload',
    'stories.view',
    'stories.approve',
    'stories.reject',
  ],
}

// Check if user has admin privileges
export async function getAdminUser(uid: string): Promise<AdminUser | null> {
  if (!adminDb) {
    console.warn('Admin DB not available - Firebase Admin SDK not initialized')
    return null
  }
  
  try {
    const adminDoc = await adminDb.collection('admins').doc(uid).get()
    
    if (!adminDoc.exists) {
      return null
    }
    
    const adminData = adminDoc.data() as Omit<AdminUser, 'uid'>
    return {
      uid,
      ...adminData,
    }
  } catch (error) {
    console.error('Error fetching admin user:', error)
    return null
  }
}

// Create admin user
export async function createAdminUser(
  uid: string,
  email: string,
  displayName: string,
  role: AdminRole
): Promise<void> {
  if (!adminDb) {
    throw new Error('Admin DB not available - Firebase Admin SDK not initialized')
  }
  
  const adminUser: Omit<AdminUser, 'uid'> = {
    email,
    displayName,
    role,
    permissions: ROLE_PERMISSIONS[role],
    isActive: true,
    createdAt: new Date().toISOString(),
  }
  
  await adminDb.collection('admins').doc(uid).set(adminUser)
}

// Update admin user's last login
export async function updateAdminLastLogin(uid: string): Promise<void> {
  if (!adminDb) {
    console.warn('Cannot update last login - Admin DB not available')
    return
  }
  
  await adminDb.collection('admins').doc(uid).update({
    lastLoginAt: new Date().toISOString(),
  })
}

// Check if user has specific permission
export function hasPermission(adminUser: AdminUser, permission: string): boolean {
  // Super admin has all permissions
  if (adminUser.role === 'super_admin') {
    return true
  }
  
  // Check for wildcard permissions
  const wildcardPermissions = adminUser.permissions.filter(p => p.endsWith('.*'))
  for (const wildcardPerm of wildcardPermissions) {
    const prefix = wildcardPerm.slice(0, -2) // Remove .*
    if (permission.startsWith(prefix + '.')) {
      return true
    }
  }
  
  // Check exact permission match
  return adminUser.permissions.includes(permission)
}

// Verify JWT token and get admin user
export async function verifyAdminToken(token: string): Promise<AdminUser | null> {
  // First try Firebase Admin SDK approach
  if (adminAuth) {
    try {
      const decodedToken = await adminAuth.verifyIdToken(token)
      const adminUser = await getAdminUser(decodedToken.uid)
      
      if (adminUser && adminUser.isActive) {
        return adminUser
      }
      
      // If no admin record found, check fallback admin
      if (decodedToken.email === 'utopaiblog@gmail.com') {
        console.log('🔐 Using fallback admin access for utopaiblog@gmail.com')
        return {
          uid: decodedToken.uid,
          email: decodedToken.email,
          displayName: decodedToken.name || 'Admin',
          role: 'super_admin',
          permissions: ROLE_PERMISSIONS.super_admin,
          isActive: true,
          createdAt: new Date().toISOString(),
        }
      }
    } catch (error) {
      console.error('Error verifying admin token:', error)
    }
  } else {
    console.warn('Firebase Admin SDK not initialized - using client-side verification')
    
    // Fallback: Use Firebase client SDK to verify token
    try {
      const { auth } = await import('@/lib/firebase')
      if (auth.currentUser && await auth.currentUser.getIdToken() === token) {
        const email = auth.currentUser.email
        if (email === 'utopaiblog@gmail.com') {
          console.log('🔐 Using fallback client-side admin verification for utopaiblog@gmail.com')
          return {
            uid: auth.currentUser.uid,
            email: email,
            displayName: auth.currentUser.displayName || 'Admin',
            role: 'super_admin',
            permissions: ROLE_PERMISSIONS.super_admin,
            isActive: true,
            createdAt: new Date().toISOString(),
          }
        }
      }
    } catch (clientError) {
      console.error('Client-side admin verification failed:', clientError)
    }
  }
  
  return null
}