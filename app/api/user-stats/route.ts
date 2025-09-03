import { NextRequest, NextResponse } from 'next/server'
import { 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

// Helper to verify Firebase user token from cookies or headers
async function verifyUserToken(request: NextRequest) {
  // Try to get user info from cookies first (session-based)
  const userIdFromCookie = request.cookies.get('user-id')?.value
  const userEmailFromCookie = request.cookies.get('user-email')?.value
  
  if (userIdFromCookie && userEmailFromCookie) {
    return { userId: userIdFromCookie, userEmail: userEmailFromCookie }
  }
  
  // Fallback to headers (for API calls with auth headers)
  const authHeader = request.headers.get('authorization')
  const userId = request.headers.get('x-user-id')
  const userEmail = request.headers.get('x-user-email')
  
  if (authHeader && userId) {
    return { userId, userEmail }
  }
  
  throw new Error('Authentication required')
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
      comments_posted: commentsCount,
      saved_posts: savedPostsCount,
      likes: likesCount,
      total_activity: savedPostsCount + commentsCount + likesCount,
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
