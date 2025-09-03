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

// GET /api/user/quiz-scores - Get user quiz scores and history
export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyUserAuth(request)
    
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limitNum = parseInt(searchParams.get('limit') || '10')
    
    // For now, we'll return empty quiz scores since the quiz system isn't implemented yet
    // In a real implementation, this would query a quiz_scores collection
    const quizScores = []
    
    // Calculate stats
    const stats = {
      totalQuizzes: 0,
      averageScore: 0,
      bestScore: 0,
      totalPoints: 0,
      currentRank: 0,
      totalUsers: 1
    }
    
    return NextResponse.json({
      success: true,
      quiz_scores: quizScores,
      stats: stats,
      pagination: {
        current_page: page,
        per_page: limitNum,
        total: 0,
        total_pages: 0
      },
      user_id: userId
    })
    
  } catch (error: any) {
    console.error('Error fetching quiz scores:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch quiz scores',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}