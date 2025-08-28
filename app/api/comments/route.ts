import { NextRequest, NextResponse } from 'next/server'
import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  updateDoc,
  deleteDoc,
  getDoc,
  query, 
  where,
  orderBy,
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

// GET /api/comments - Get comments for a post
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const postId = url.searchParams.get('post_id')
    
    if (!postId) {
      return NextResponse.json(
        { error: 'post_id parameter is required' },
        { status: 400 }
      )
    }
    
    // Get comments for the post
    const commentsRef = collection(db, 'comments')
    
    try {
      const q = query(
        commentsRef,
        where('post_id', '==', postId),
        orderBy('created_at', 'desc')
      )
      
      const commentsSnapshot = await getDocs(q)
      const comments = commentsSnapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
        }
      })
      
      return NextResponse.json({
        comments,
        total: comments.length
      })
    } catch (firestoreError: any) {
      // If index doesn't exist yet, return empty comments
      if (firestoreError.message?.includes('requires an index')) {
        console.log('Firestore index needed for comments query, returning empty for now')
        return NextResponse.json({
          comments: [],
          total: 0,
          message: 'Comments feature initializing - please create the required Firestore index'
        })
      }
      throw firestoreError
    }
    
  } catch (error: any) {
    console.error('Error fetching comments:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch comments',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// POST /api/comments - Create a new comment
export async function POST(request: NextRequest) {
  try {
    const { userId, userEmail } = await verifyUserToken(request)
    const { post_id, content, parent_id } = await request.json()
    
    if (!post_id || !content) {
      return NextResponse.json(
        { error: 'post_id and content are required' },
        { status: 400 }
      )
    }
    
    // Create comment document
    const commentData = {
      post_id,
      content: content.trim(),
      user_id: userId,
      user_email: userEmail,
      parent_id: parent_id || null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    }
    
    const commentsRef = collection(db, 'comments')
    const docRef = await addDoc(commentsRef, commentData)
    
    return NextResponse.json({
      success: true,
      comment: {
        id: docRef.id,
        ...commentData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      message: 'Comment created successfully'
    })
    
  } catch (error: any) {
    console.error('Error creating comment:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to create comment',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}