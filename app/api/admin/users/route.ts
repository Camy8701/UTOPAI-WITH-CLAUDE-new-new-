import { NextRequest, NextResponse } from 'next/server'
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Initialize Firebase Admin SDK
const getAdminAuth = () => {
  if (getApps().length === 0) {
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')
    
    if (!privateKey || privateKey.includes('PLACEHOLDER')) {
      throw new Error('Firebase Admin SDK not configured - missing private key')
    }

    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        privateKey: privateKey,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      }),
    })
  }
  
  return getAuth()
}

export async function GET(request: NextRequest) {
  try {
    // Basic admin authentication check (you can enhance this)
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const adminAuth = getAdminAuth()
    const adminDb = getFirestore()
    
    // Get all users from Firebase Auth (paginated for performance)
    const listUsersResult = await adminAuth.listUsers(1000) // Max 1000 users per request
    
    // Get additional user data from Firestore (likes, posts, comments counts)
    const usersWithStats = await Promise.all(
      listUsersResult.users.map(async (user) => {
        try {
          // Get user stats from Firestore
          const userStatsPromises = [
            // Count user's posts
            adminDb.collection('blog_posts').where('author_id', '==', user.uid).count().get(),
            // Count user's comments  
            adminDb.collection('comments').where('user_id', '==', user.uid).count().get(),
            // Count user's likes
            adminDb.collection('likes').where('user_id', '==', user.uid).count().get(),
          ]

          const [postsCount, commentsCount, likesCount] = await Promise.all(userStatsPromises)

          return {
            id: user.uid,
            email: user.email || '',
            full_name: user.displayName || null,
            avatar_url: user.photoURL || null,
            created_at: user.metadata.creationTime,
            updated_at: user.metadata.lastSignInTime || user.metadata.creationTime,
            google_id: user.providerData.find(p => p.providerId === 'google.com')?.uid || null,
            is_active: !user.disabled,
            role: user.customClaims?.admin ? 'admin' : 'user',
            last_login: user.metadata.lastSignInTime,
            post_count: postsCount.data().count,
            comment_count: commentsCount.data().count,
            like_count: likesCount.data().count,
          }
        } catch (error) {
          console.error(`Error fetching stats for user ${user.uid}:`, error)
          // Return basic user info if stats fetching fails
          return {
            id: user.uid,
            email: user.email || '',
            full_name: user.displayName || null,
            avatar_url: user.photoURL || null,
            created_at: user.metadata.creationTime,
            updated_at: user.metadata.lastSignInTime || user.metadata.creationTime,
            google_id: user.providerData.find(p => p.providerId === 'google.com')?.uid || null,
            is_active: !user.disabled,
            role: user.customClaims?.admin ? 'admin' : 'user',
            last_login: user.metadata.lastSignInTime,
            post_count: 0,
            comment_count: 0,
            like_count: 0,
          }
        }
      })
    )

    return NextResponse.json({
      users: usersWithStats,
      totalUsers: listUsersResult.users.length,
      pageToken: listUsersResult.pageToken,
    })

  } catch (error: any) {
    console.error('Error fetching users:', error)
    
    if (error.message?.includes('Firebase Admin SDK not configured')) {
      return NextResponse.json(
        { 
          error: 'Firebase Admin SDK not configured properly',
          details: 'Missing or invalid Firebase admin credentials'
        },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch users',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}