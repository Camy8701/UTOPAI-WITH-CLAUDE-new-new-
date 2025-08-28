import { NextRequest, NextResponse } from 'next/server'
import { 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

// Helper to verify Firebase user token
async function verifyUserToken(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const userId = request.headers.get('x-user-id')
  const userEmail = request.headers.get('x-user-email')
  
  if (!authHeader || !userId) {
    throw new Error('Authentication required')
  }
  
  return { userId, userEmail }
}

// GET /api/user-stats - Get user statistics
export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyUserToken(request)
    
    // Get user's saved posts count
    const savedPostsRef = collection(db, 'savedPosts')
    const savedPostsQuery = query(
      savedPostsRef,
      where('userId', '==', userId)
    )
    const savedPostsSnapshot = await getDocs(savedPostsQuery)
    const savedPostsCount = savedPostsSnapshot.size
    
    // Get user's comments count
    const commentsRef = collection(db, 'comments')
    const commentsQuery = query(
      commentsRef,
      where('user_id', '==', userId)
    )
    const commentsSnapshot = await getDocs(commentsQuery)
    const commentsCount = commentsSnapshot.size
    
    // Get user's likes count
    const likesRef = collection(db, 'likes')
    const likesQuery = query(
      likesRef,
      where('user_id', '==', userId)
    )
    const likesSnapshot = await getDocs(likesQuery)
    const likesCount = likesSnapshot.size
    
    return NextResponse.json({
      stats: {
        saved_posts: savedPostsCount,
        comments: commentsCount,
        likes: likesCount,
        total_activity: savedPostsCount + commentsCount + likesCount
      },
      user_id: userId
    })
    
  } catch (error: any) {
    console.error('Error fetching user stats:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch user stats',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}
