import { NextRequest, NextResponse } from 'next/server'
import { 
  collection, 
  doc, 
  addDoc, 
  deleteDoc, 
  getDocs, 
  getDoc,
  query, 
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp 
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

// GET /api/saved-posts - Get user's saved posts
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Saved Posts API - Starting GET request')
    
    const { userId } = await verifyUserAuth(request)
    console.log('✅ Authentication successful for user:', userId)
    
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('limit') || '12')
    
    console.log('📊 Query parameters:', { page, pageSize, userId })
    
    // Check if db is available
    if (!db) {
      console.error('❌ Firebase db is not initialized - returning empty state gracefully')
      return NextResponse.json({
        success: true,
        saved_posts: [],
        total: 0,
        page,
        page_size: pageSize,
        message: 'No saved posts yet. Start exploring the blog to save posts!'
      })
    }
    
    console.log('🔗 Firebase db available, querying saved posts...')
    
    // Get saved posts for user - use a simpler query first
    const savedPostsRef = collection(db, 'savedPosts')
    console.log('📂 Created collection reference')
    
    // Start with a basic query without orderBy to avoid index issues
    const q = query(
      savedPostsRef,
      where('userId', '==', userId),
      limit(pageSize)
    )
    
    console.log('🔍 Executing Firestore query...')
    
    const savedPostsSnapshot = await getDocs(q)
    console.log('📊 Query executed successfully. Documents found:', savedPostsSnapshot.docs.length)
    
    const savedPostsData = savedPostsSnapshot.docs.map(doc => {
      const data = doc.data()
      console.log('📄 Processing doc:', doc.id, data)
      return {
        id: doc.id,
        ...data
      }
    })
    
    console.log('🔄 Processing', savedPostsData.length, 'saved posts...')
    
    // If no saved posts, return empty result immediately
    if (savedPostsData.length === 0) {
      console.log('📭 No saved posts found for user')
      return NextResponse.json({
        saved_posts: [],
        total: 0,
        page,
        page_size: pageSize
      })
    }
    
    // Get full post details for each saved post
    console.log('🔄 Fetching post details for saved posts...')
    const savedPostsWithDetails = await Promise.all(
      savedPostsData.map(async (savedPost: any, index: number) => {
        try {
          console.log(`📖 Processing saved post ${index + 1}/${savedPostsData.length}:`, savedPost.postId)
          
          if (!savedPost.postId) {
            console.warn('⚠️ Saved post missing postId:', savedPost)
            return null
          }
          
          const postRef = doc(db, 'blog_posts', savedPost.postId)
          const postSnapshot = await getDoc(postRef)
          console.log('📄 Post lookup result:', { exists: postSnapshot.exists(), postId: savedPost.postId })
          
          if (postSnapshot.exists()) {
            const postData = postSnapshot.data()
            return {
              id: savedPost.id,
              saved_at: savedPost.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              post: {
                id: savedPost.postId,
                title: postData.title || savedPost.postTitle,
                excerpt: postData.excerpt || '',
                slug: postData.slug || savedPost.postSlug,
                thumbnail_url: postData.thumbnail_url || null,
                created_at: postData.created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
                content_type: postData.content_type || 'article',
                section: postData.section || 'general',
                like_count: postData.like_count || 0,
                comment_count: postData.comment_count || 0,
                read_time: postData.read_time ? `${postData.read_time} min` : null,
                author_name: postData.author_name || 'Unknown',
                author_avatar: null
              }
            }
          } else {
            // Post no longer exists, but keep the saved entry with basic info
            return {
              id: savedPost.id,
              saved_at: savedPost.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              post: {
                id: savedPost.postId,
                title: savedPost.postTitle + ' (Post no longer available)',
                excerpt: 'This post may have been deleted or moved.',
                slug: savedPost.postSlug || '',
                thumbnail_url: null,
                created_at: new Date().toISOString(),
                content_type: 'article',
                section: 'general',
                like_count: 0,
                comment_count: 0,
                read_time: null,
                author_name: 'Unknown',
                author_avatar: null
              }
            }
          }
        } catch (error) {
          console.error(`Error fetching post details for ${savedPost.postId}:`, error)
          return null
        }
      })
    )
    
    // Filter out any null results
    const validSavedPosts = savedPostsWithDetails.filter(post => post !== null)
    console.log('✅ Successfully processed saved posts:', validSavedPosts.length)
    
    const result = {
      saved_posts: validSavedPosts,
      total: validSavedPosts.length,
      page,
      page_size: pageSize
    }
    
    console.log('📤 Returning API response:', result)
    return NextResponse.json(result)
    
  } catch (error: any) {
    console.error('❌ Error fetching saved posts:', error)
    console.error('❌ Error stack:', error.stack)
    
    if (error.message === 'Authentication required') {
      console.log('🔐 Authentication error - returning 401')
      return NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required',
          saved_posts: [],
          total: 0
        },
        { status: 401 }
      )
    }
    
    // For development, return a more detailed error
    const errorDetails = {
      message: error.message || 'Unknown error',
      code: error.code || 'unknown',
      name: error.name || 'Error'
    }
    
    console.error('💥 Detailed error info:', errorDetails)
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch saved posts',
        details: errorDetails,
        saved_posts: [],
        total: 0
      },
      { status: 500 }
    )
  }
}

// POST /api/saved-posts - Save or unsave a post
export async function POST(request: NextRequest) {
  try {
    const { userId } = await verifyUserAuth(request)
    const { postId, postTitle, postSlug, action } = await request.json()
    
    if (!postId || !postTitle) {
      return NextResponse.json(
        { error: 'Post ID and title are required' },
        { status: 400 }
      )
    }
    
    const savedPostsRef = collection(db, 'savedPosts')
    const q = query(
      savedPostsRef,
      where('userId', '==', userId),
      where('postId', '==', postId)
    )
    
    const existingSaves = await getDocs(q)
    
    if (action === 'save') {
      if (!existingSaves.empty) {
        return NextResponse.json({
          success: true,
          saved: true,
          message: 'Post already saved'
        })
      }
      
      // Add save
      const saveData = {
        userId,
        postId,
        postTitle,
        postSlug,
        createdAt: serverTimestamp()
      }
      
      const docRef = await addDoc(savedPostsRef, saveData)
      
      return NextResponse.json({
        success: true,
        saved: true,
        message: 'Post saved successfully',
        saveId: docRef.id
      })
      
    } else if (action === 'unsave') {
      if (existingSaves.empty) {
        return NextResponse.json({
          success: true,
          saved: false,
          message: 'Post was not saved'
        })
      }
      
      // Remove save
      const saveDoc = existingSaves.docs[0]
      await deleteDoc(saveDoc.ref)
      
      return NextResponse.json({
        success: true,
        saved: false,
        message: 'Post unsaved successfully'
      })
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "save" or "unsave"' },
        { status: 400 }
      )
    }
    
  } catch (error: any) {
    console.error('Error saving/unsaving post:', error)
    
    if (error.message === 'Authentication required') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to save/unsave post',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}
