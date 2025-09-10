import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  orderBy, 
  where,
  getDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore'
import { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject 
} from 'firebase/storage'
import { db, storage, auth } from './firebase'

export interface BlogPost {
  id?: string
  title: string
  content: string
  excerpt?: string
  slug: string
  category: string
  content_type: 'story' | 'news' | 'tool' | 'article' | 'hero' | 'featured_ai_fictions' | 'digital_products' | 'ai_tool' | 'carousel_item' | 'featured_story' | 'static_news'
  published: boolean
  featured: boolean
  thumbnail_url?: string
  video_url?: string
  audio_url?: string
  author_id: string
  author_name?: string
  tags?: string[]
  read_time?: number
  view_count?: number
  like_count?: number
  comment_count?: number
  created_at?: any
  updated_at?: any
  // Product-specific fields for digital_products content_type
  price?: string
  preview_url?: string
  buy_url?: string
  product_features?: string[]
  // AI Tool-specific fields for ai_tool content_type
  tool_url?: string
  tool_features?: string[]
  published_at?: any
  hidden_from_sections?: string[] // Array of section names where this post should be hidden
}

export interface Comment {
  id?: string
  content: string
  post_id: string
  user_id: string
  user_name?: string
  user_avatar?: string
  parent_id?: string
  status: 'approved' | 'pending' | 'rejected'
  created_at?: any
  updated_at?: any
}

// Generate URL-friendly slug from title
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Remove multiple hyphens
    .trim()
    .slice(0, 60) // Limit length
}

// Calculate estimated read time
export function calculateReadTime(content: string): number {
  const wordsPerMinute = 200
  const wordCount = content.split(/\s+/).length
  return Math.ceil(wordCount / wordsPerMinute)
}

// Upload file to Firebase Storage
export async function uploadFile(
  file: File, 
  path: string, 
  userId?: string,
  postId?: string
): Promise<string> {
  try {
    // Check if Firebase Storage is initialized
    if (!storage) {
      throw new Error('Firebase Storage is not configured. Please check your environment variables.')
    }
    
    // Check if user ID is provided
    console.log('Upload initiated for user:', userId || 'No user provided');
    
    if (!userId) {
      throw new Error('User ID must be provided to upload files. Please log in.');
    }
    
    // Validate file
    if (!file) {
      throw new Error('No file provided')
    }
    
    console.log('File details:', {
      name: file.name,
      size: file.size,
      type: file.type
    })
    
    // Check file size (max 10MB for images, 50MB for audio)
    const maxSize = path === 'audio' ? 50 * 1024 * 1024 : 10 * 1024 * 1024
    if (file.size > maxSize) {
      throw new Error(`File too large. Max size: ${maxSize / 1024 / 1024}MB`)
    }
    
    // Validate file type
    if (path === 'thumbnails' && !file.type.startsWith('image/')) {
      throw new Error('Thumbnail must be an image file (JPG, PNG, GIF, etc.)')
    }
    
    if (path === 'audio' && !file.type.startsWith('audio/')) {
      throw new Error('Audio file must be an audio format (MP3, WAV, M4A, etc.)')
    }
    
    const timestamp = Date.now()
    const filename = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`
    // Simplified path structure to avoid Storage rules issues
    const fullPath = `${path}/${filename}`
    
    console.log('Uploading to Firebase Storage path:', fullPath)
    console.log('Storage bucket:', storage.app?.options?.storageBucket || 'Storage bucket not available')
    
    const storageRef = ref(storage, fullPath)
    console.log('Storage reference created:', storageRef.toString())
    
    const snapshot = await uploadBytes(storageRef, file)
    console.log('Upload completed successfully:', snapshot.metadata)
    
    const downloadURL = await getDownloadURL(snapshot.ref)
    console.log('Download URL obtained:', downloadURL)
    
    // Validate URL format
    if (!downloadURL || (!downloadURL.includes('firebase') && !downloadURL.includes('googleapis.com'))) {
      throw new Error('Invalid download URL generated')
    }
    
    return downloadURL
  } catch (error: any) {
    console.error('Firebase upload error:', error)
    console.error('Error code:', error.code)
    console.error('Error message:', error.message)
    console.error('Full error object:', error)
    
    // Provide user-friendly error messages with specific HTTP status info
    if (error.code === 'storage/unauthorized') {
      throw new Error(`Upload unauthorized for user ${userId || 'unknown'}. Firebase Storage rules may be too restrictive or you may not be properly authenticated.`)
    } else if (error.code === 'storage/canceled') {
      throw new Error('Upload was canceled.')
    } else if (error.code === 'storage/unknown') {
      // Check if this is an HTTP 412 (Precondition Failed)
      const errorMsg = error.message || '';
      if (errorMsg.includes('412')) {
        throw new Error('Firebase Storage rules are blocking uploads (HTTP 412). Please contact the administrator to update Storage security rules.')
      }
      throw new Error(`Storage error: ${errorMsg}. This is likely a Firebase Storage rules or authentication issue.`)
    } else if (error.code === 'storage/quota-exceeded') {
      throw new Error('Storage quota exceeded. Please contact the administrator.')
    } else if (error.code === 'storage/object-not-found') {
      throw new Error('Storage bucket not found. Please check Firebase configuration.')
    } else if (error.code === 'storage/unauthenticated') {
      throw new Error('Authentication required for uploads. Please log in and try again.')
    }
    
    throw new Error(`Upload failed: ${error.message || 'Unknown error'}. Please check your internet connection and try again.`)
  }
}

// Delete file from Firebase Storage
export async function deleteFile(url: string): Promise<void> {
  try {
    const fileRef = ref(storage, url)
    await deleteObject(fileRef)
  } catch (error) {
    console.error('Error deleting file:', error)
    // Don't throw error - file might not exist
  }
}

// Blog Posts Management
export class BlogPostsAdmin {
  static async createPost(postData: Omit<BlogPost, 'id'>): Promise<string> {
    try {
      const postsRef = collection(db, 'blog_posts')
      
      // Generate slug if not provided
      if (!postData.slug) {
        postData.slug = generateSlug(postData.title)
      }
      
      // Calculate read time
      postData.read_time = calculateReadTime(postData.content)
      
      // Clean data - remove undefined fields and add timestamps
      const cleanedData = Object.fromEntries(
        Object.entries(postData).filter(([key, value]) => value !== undefined)
      )
      
      const postWithTimestamps = {
        ...cleanedData,
        view_count: 0,
        like_count: 0,
        comment_count: 0,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
        published_at: cleanedData.published ? serverTimestamp() : null
      }
      
      const docRef = await addDoc(postsRef, postWithTimestamps)
      console.log('Post created with ID:', docRef.id)
      return docRef.id
    } catch (error) {
      console.error('Error creating post:', error)
      throw new Error('Failed to create post')
    }
  }

  static async updatePost(postId: string, updates: Partial<BlogPost>): Promise<void> {
    try {
      const postRef = doc(db, 'blog_posts', postId)
      
      // Regenerate slug if title changed
      if (updates.title && !updates.slug) {
        updates.slug = generateSlug(updates.title)
      }
      
      // Recalculate read time if content changed
      if (updates.content) {
        updates.read_time = calculateReadTime(updates.content)
      }
      
      // Update timestamp
      updates.updated_at = serverTimestamp()
      
      // Set published_at if post is being published
      if (updates.published === true) {
        const currentPost = await getDoc(postRef)
        if (currentPost.exists() && !currentPost.data().published_at) {
          updates.published_at = serverTimestamp()
        }
      } else if (updates.published === false) {
        updates.published_at = null
      }
      
      // Clean data - remove undefined fields before updating
      const cleanedUpdates = Object.fromEntries(
        Object.entries(updates).filter(([key, value]) => value !== undefined)
      )
      
      await updateDoc(postRef, cleanedUpdates)
      console.log('Post updated:', postId)
    } catch (error) {
      console.error('Error updating post:', error)
      throw new Error('Failed to update post')
    }
  }

  static async deletePost(postId: string): Promise<void> {
    try {
      const batch = writeBatch(db)
      
      // Delete the post
      const postRef = doc(db, 'blog_posts', postId)
      batch.delete(postRef)
      
      // Delete associated comments
      const commentsQuery = query(
        collection(db, 'comments'), 
        where('post_id', '==', postId)
      )
      const commentsSnapshot = await getDocs(commentsQuery)
      commentsSnapshot.docs.forEach(commentDoc => {
        batch.delete(commentDoc.ref)
      })
      
      // Delete associated likes
      const likesQuery = query(
        collection(db, 'likes'), 
        where('post_id', '==', postId)
      )
      const likesSnapshot = await getDocs(likesQuery)
      likesSnapshot.docs.forEach(likeDoc => {
        batch.delete(likeDoc.ref)
      })
      
      await batch.commit()
      console.log('Post and associated data deleted:', postId)
    } catch (error) {
      console.error('Error deleting post:', error)
      throw new Error('Failed to delete post')
    }
  }

  static async hidePostFromSection(postId: string, sectionName: string): Promise<void> {
    try {
      const postRef = doc(db, 'blog_posts', postId)
      const postDoc = await getDoc(postRef)
      
      if (!postDoc.exists()) {
        throw new Error('Post not found')
      }
      
      const postData = postDoc.data() as BlogPost
      const hiddenSections = postData.hidden_from_sections || []
      
      if (!hiddenSections.includes(sectionName)) {
        hiddenSections.push(sectionName)
        await updateDoc(postRef, {
          hidden_from_sections: hiddenSections,
          updated_at: serverTimestamp()
        })
      }
      
      console.log(`Post ${postId} hidden from section: ${sectionName}`)
    } catch (error) {
      console.error('Error hiding post from section:', error)
      throw new Error('Failed to hide post from section')
    }
  }

  static async showPostInSection(postId: string, sectionName: string): Promise<void> {
    try {
      const postRef = doc(db, 'blog_posts', postId)
      const postDoc = await getDoc(postRef)
      
      if (!postDoc.exists()) {
        throw new Error('Post not found')
      }
      
      const postData = postDoc.data() as BlogPost
      const hiddenSections = postData.hidden_from_sections || []
      const updatedSections = hiddenSections.filter(section => section !== sectionName)
      
      await updateDoc(postRef, {
        hidden_from_sections: updatedSections,
        updated_at: serverTimestamp()
      })
      
      console.log(`Post ${postId} shown in section: ${sectionName}`)
    } catch (error) {
      console.error('Error showing post in section:', error)
      throw new Error('Failed to show post in section')
    }
  }

  static async getAllPosts(): Promise<BlogPost[]> {
    try {
      // Check if Firebase is properly initialized
      if (!db) {
        console.warn('Firebase not configured - returning empty posts array')
        return []
      }
      
      const postsRef = collection(db, 'blog_posts')
      // Simple query without compound indexes to avoid index requirement
      const q = query(postsRef, orderBy('created_at', 'desc'))
      const querySnapshot = await getDocs(q)
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlogPost[]
    } catch (error) {
      console.error('Error getting posts:', error)
      return []
    }
  }

  static async getPostsByCategory(category: string): Promise<BlogPost[]> {
    try {
      // Check if Firebase is properly initialized
      if (!db) {
        console.warn('Firebase not configured - returning empty posts array')
        return []
      }
      
      const postsRef = collection(db, 'blog_posts')
      // Simple query to avoid compound index requirement
      const q = query(
        postsRef, 
        where('category', '==', category),
        orderBy('created_at', 'desc')
      )
      const querySnapshot = await getDocs(q)
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlogPost[]
    } catch (error) {
      console.error('Error getting posts by category:', error)
      return []
    }
  }
}

// Comments Management
export class CommentsAdmin {
  static async getAllComments(): Promise<Comment[]> {
    try {
      const commentsRef = collection(db, 'comments')
      const q = query(commentsRef, orderBy('created_at', 'desc'))
      const querySnapshot = await getDocs(q)
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Comment[]
    } catch (error) {
      console.error('Error getting comments:', error)
      return []
    }
  }

  static async updateCommentStatus(
    commentId: string, 
    status: 'approved' | 'pending' | 'rejected'
  ): Promise<void> {
    try {
      const commentRef = doc(db, 'comments', commentId)
      await updateDoc(commentRef, {
        status,
        updated_at: serverTimestamp()
      })
      console.log('Comment status updated:', commentId, status)
    } catch (error) {
      console.error('Error updating comment status:', error)
      throw new Error('Failed to update comment status')
    }
  }

  static async deleteComment(commentId: string): Promise<void> {
    try {
      const commentRef = doc(db, 'comments', commentId)
      await deleteDoc(commentRef)
      console.log('Comment deleted:', commentId)
    } catch (error) {
      console.error('Error deleting comment:', error)
      throw new Error('Failed to delete comment')
    }
  }

  static async updateComment(commentId: string, content: string): Promise<void> {
    try {
      const commentRef = doc(db, 'comments', commentId)
      await updateDoc(commentRef, {
        content,
        updated_at: serverTimestamp()
      })
      console.log('Comment updated:', commentId)
    } catch (error) {
      console.error('Error updating comment:', error)
      throw new Error('Failed to update comment')
    }
  }
}

// Categories for posts
export const POST_CATEGORIES = [
  'AI Stories',
  'AI News', 
  'AI Tools',
  'Technology',
  'Future Fiction',
  'Machine Learning',
  'Deep Learning',
  'Robotics',
  'Innovation',
  'Science',
  'Business',
  'Education',
  'Entertainment'
] as const

export type PostCategory = typeof POST_CATEGORIES[number]