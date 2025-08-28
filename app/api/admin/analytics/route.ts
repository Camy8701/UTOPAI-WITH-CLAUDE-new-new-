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

export async function GET(request: NextRequest) {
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
    
    // Fetch all analytics data concurrently for better performance
    const [
      postsSnapshot,
      commentsSnapshot,
      likesSnapshot,
      usersResult
    ] = await Promise.all([
      // Get all blog posts
      db.collection('blog_posts').get(),
      // Get all comments
      db.collection('comments').get(),
      // Get all likes
      db.collection('likes').get(),
      // Get user count from Firebase Auth
      auth.listUsers(1000) // Max 1000 for now
    ])

    // Process posts data
    const posts = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    const publishedPosts = posts.filter(post => post.published === true)
    const draftPosts = posts.filter(post => post.published !== true)
    
    // Process comments data
    const comments = commentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    const approvedComments = comments.filter(comment => comment.status === 'approved')
    const pendingComments = comments.filter(comment => comment.status === 'pending')
    
    // Process likes data
    const likes = likesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))

    // Get recent posts (last 10)
    const recentPosts = posts
      .sort((a, b) => {
        const aTime = a.created_at?.toMillis() || 0
        const bTime = b.created_at?.toMillis() || 0
        return bTime - aTime
      })
      .slice(0, 10)
      .map(post => ({
        title: post.title || 'Untitled',
        created_at: post.created_at?.toDate()?.toISOString() || new Date().toISOString(),
        status: post.published ? 'published' : 'draft',
        slug: post.slug || '',
        like_count: post.like_count || 0,
        comment_count: post.comment_count || 0
      }))

    // Get top posts by likes (last 10)
    const topPosts = posts
      .filter(post => post.published) // Only published posts
      .sort((a, b) => (b.like_count || 0) - (a.like_count || 0))
      .slice(0, 10)
      .map(post => ({
        title: post.title || 'Untitled',
        slug: post.slug || '',
        like_count: post.like_count || 0,
        comment_count: post.comment_count || 0
      }))

    // Get recent users (last 10)
    const recentUsers = usersResult.users
      .sort((a, b) => {
        const aTime = new Date(a.metadata.creationTime).getTime()
        const bTime = new Date(b.metadata.creationTime).getTime()
        return bTime - aTime
      })
      .slice(0, 10)
      .map(user => ({
        email: user.email || '',
        full_name: user.displayName || null,
        created_at: user.metadata.creationTime,
        avatar_url: user.photoURL || null
      }))

    const analyticsData = {
      totalPosts: posts.length,
      publishedPosts: publishedPosts.length,
      draftPosts: draftPosts.length,
      totalComments: comments.length,
      approvedComments: approvedComments.length,
      pendingComments: pendingComments.length,
      totalUsers: usersResult.users.length,
      totalLikes: likes.length,
      recentPosts,
      topPosts,
      recentUsers
    }

    return NextResponse.json({
      analytics: analyticsData,
      lastUpdated: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('Error fetching analytics:', error)
    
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
        error: 'Failed to fetch analytics',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}