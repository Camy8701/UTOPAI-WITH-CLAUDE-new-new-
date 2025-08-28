import { NextRequest, NextResponse } from 'next/server'
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Initialize Firebase Admin SDK
const getAdminServices = () => {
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
  
  return {
    auth: getAuth(),
    db: getFirestore()
  }
}

// DELETE /api/admin/users/[userId] - Delete a user and all their data
export async function DELETE(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    // Basic admin authentication check
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const { auth, db } = getAdminServices()
    const userId = params.userId

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Check if user exists
    try {
      await auth.getUser(userId)
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }
      throw error
    }

    // Start a batch operation to delete all user data
    const batch = db.batch()
    let deletedItems = {
      posts: 0,
      comments: 0,
      likes: 0,
      savedPosts: 0
    }

    // 1. Delete user's blog posts
    const postsSnapshot = await db.collection('blog_posts').where('author_id', '==', userId).get()
    postsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedItems.posts++
    })

    // 2. Delete user's comments
    const commentsSnapshot = await db.collection('comments').where('user_id', '==', userId).get()
    commentsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedItems.comments++
    })

    // 3. Delete user's likes
    const likesSnapshot = await db.collection('likes').where('user_id', '==', userId).get()
    likesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedItems.likes++
    })

    // 4. Delete user's saved posts
    const savedPostsSnapshot = await db.collection('saved_posts').where('user_id', '==', userId).get()
    savedPostsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedItems.savedPosts++
    })

    // 5. Delete user profile if it exists
    const profileRef = db.collection('profiles').doc(userId)
    batch.delete(profileRef)

    // Execute the batch delete for Firestore data
    await batch.commit()
    console.log(`Deleted Firestore data for user ${userId}:`, deletedItems)

    // 6. Finally, delete the user from Firebase Auth
    await auth.deleteUser(userId)
    console.log(`Successfully deleted user ${userId} from Firebase Auth`)

    return NextResponse.json({
      message: 'User and all associated data deleted successfully',
      userId,
      deletedItems
    })

  } catch (error: any) {
    console.error('Error deleting user:', error)
    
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
        error: 'Failed to delete user',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// PUT /api/admin/users/[userId] - Update user status (enable/disable)
export async function PUT(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    // Basic admin authentication check
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const { auth } = getAdminServices()
    const userId = params.userId
    const { disabled } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Update user status in Firebase Auth
    await auth.updateUser(userId, { disabled })

    return NextResponse.json({
      message: `User ${disabled ? 'disabled' : 'enabled'} successfully`,
      userId,
      disabled
    })

  } catch (error: any) {
    console.error('Error updating user status:', error)
    
    if (error.code === 'auth/user-not-found') {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to update user status',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}