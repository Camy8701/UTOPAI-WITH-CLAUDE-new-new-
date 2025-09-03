import { NextRequest, NextResponse } from 'next/server'
import { 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy,
  limit
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

// Helper to verify user authentication
async function verifyUserAuth(request: NextRequest) {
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

// GET /api/user/activities - Get user activity history
export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyUserAuth(request)
    
    const searchParams = request.nextUrl.searchParams
    const limitNum = parseInt(searchParams.get('limit') || '50')
    const activityType = searchParams.get('type')
    
    // For now, we'll create some sample activities since the full activity tracking
    // system isn't implemented yet. In a real app, this would query actual user activities.
    const activities = []
    
    // You could query from various collections like:
    // - savedPosts (for save activities)
    // - likes (for like activities) 
    // - comments (for comment activities)
    // - user activity log table
    
    // For now, return empty activities array with proper structure
    // This will be populated as users interact with the site
    
    return NextResponse.json({
      success: true,
      activities: activities,
      total: activities.length,
      user_id: userId
    })
    
  } catch (error: any) {
    console.error('Error fetching user activities:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch user activities',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}