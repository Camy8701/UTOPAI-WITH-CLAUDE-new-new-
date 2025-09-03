import { NextRequest, NextResponse } from 'next/server'
import { 
  doc, 
  getDoc, 
  setDoc,
  updateDoc 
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

// GET /api/user/profile - Get user profile
export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyUserAuth(request)
    
    // Get user profile from Firestore
    const profileRef = doc(db, 'users', userId)
    const profileSnap = await getDoc(profileRef)
    
    if (profileSnap.exists()) {
      const profileData = profileSnap.data()
      return NextResponse.json({
        success: true,
        profile: profileData
      })
    } else {
      return NextResponse.json({
        success: false,
        error: 'Profile not found'
      }, { status: 404 })
    }
    
  } catch (error: any) {
    console.error('Error fetching user profile:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch user profile',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// PUT /api/user/profile - Update user profile
export async function PUT(request: NextRequest) {
  try {
    const { userId } = await verifyUserAuth(request)
    const body = await request.json()
    
    // Extract allowed fields
    const allowedFields = [
      'full_name', 
      'bio', 
      'avatar_url',
      'notifications_enabled', 
      'email_notifications', 
      'theme_preference'
    ]
    
    const updateData: any = {}
    
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }
    
    // Add timestamp
    updateData.updated_at = new Date().toISOString()
    
    if (Object.keys(updateData).length === 1) { // Only timestamp
      return NextResponse.json({
        success: false,
        error: 'No valid fields to update'
      }, { status: 400 })
    }
    
    // Update user profile in Firestore
    const profileRef = doc(db, 'users', userId)
    await updateDoc(profileRef, updateData)
    
    // Return updated profile
    const updatedProfileSnap = await getDoc(profileRef)
    const updatedProfile = updatedProfileSnap.data()
    
    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      profile: updatedProfile
    })
    
  } catch (error: any) {
    console.error('Error updating user profile:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to update user profile',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}