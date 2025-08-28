import { NextRequest, NextResponse } from 'next/server'
import { 
  doc, 
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp 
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

// GET /api/comments/[id] - Get a specific comment
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    const commentRef = doc(db, 'comments', id)
    const commentSnapshot = await getDoc(commentRef)
    
    if (!commentSnapshot.exists()) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      )
    }
    
    const data = commentSnapshot.data()
    return NextResponse.json({
      comment: {
        id: commentSnapshot.id,
        ...data,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
        updated_at: data.updated_at?.toDate?.()?.toISOString() || new Date().toISOString()
      }
    })
    
  } catch (error: any) {
    console.error('Error fetching comment:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch comment',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// PUT /api/comments/[id] - Update a comment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyUserToken(request)
    const { id } = await params
    const { content } = await request.json()
    
    if (!content) {
      return NextResponse.json(
        { error: 'content is required' },
        { status: 400 }
      )
    }
    
    const commentRef = doc(db, 'comments', id)
    const commentSnapshot = await getDoc(commentRef)
    
    if (!commentSnapshot.exists()) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      )
    }
    
    const commentData = commentSnapshot.data()
    
    // Check if user owns the comment
    if (commentData.user_id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized - you can only edit your own comments' },
        { status: 403 }
      )
    }
    
    // Update comment
    await updateDoc(commentRef, {
      content: content.trim(),
      updated_at: serverTimestamp()
    })
    
    return NextResponse.json({
      success: true,
      message: 'Comment updated successfully'
    })
    
  } catch (error: any) {
    console.error('Error updating comment:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to update comment',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// DELETE /api/comments/[id] - Delete a comment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyUserToken(request)
    const { id } = await params
    
    const commentRef = doc(db, 'comments', id)
    const commentSnapshot = await getDoc(commentRef)
    
    if (!commentSnapshot.exists()) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      )
    }
    
    const commentData = commentSnapshot.data()
    
    // Check if user owns the comment
    if (commentData.user_id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized - you can only delete your own comments' },
        { status: 403 }
      )
    }
    
    // Delete comment
    await deleteDoc(commentRef)
    
    return NextResponse.json({
      success: true,
      message: 'Comment deleted successfully'
    })
    
  } catch (error: any) {
    console.error('Error deleting comment:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to delete comment',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}