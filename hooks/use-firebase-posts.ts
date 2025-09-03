import { useState, useEffect } from 'react'
import { BlogPostsAdmin } from '@/lib/firebase-admin'
import type { BlogPost } from '@/lib/firebase-admin'

interface UseFirebasePostsOptions {
  featured?: boolean
  category?: string
  contentType?: string | string[] // Add content_type filtering
  published?: boolean
  limit?: number
  sectionName?: string // Section name to filter out hidden posts
}

interface UseFirebasePostsReturn {
  posts: BlogPost[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useFirebasePosts(options: UseFirebasePostsOptions = {}): UseFirebasePostsReturn {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPosts = async () => {
    try {
      setLoading(true)
      setError(null)

      let allPosts: BlogPost[] = []

      if (options.category) {
        allPosts = await BlogPostsAdmin.getPostsByCategory(options.category)
      } else {
        allPosts = await BlogPostsAdmin.getAllPosts()
      }

      // Filter by published status (default to published only)
      if (options.published !== false) {
        allPosts = allPosts.filter(post => post.published === true)
      }

      // Filter by featured status
      if (options.featured !== undefined) {
        allPosts = allPosts.filter(post => post.featured === options.featured)
      }

      // Filter by content_type
      if (options.contentType) {
        const contentTypes = Array.isArray(options.contentType) ? options.contentType : [options.contentType]
        allPosts = allPosts.filter(post => contentTypes.includes(post.content_type))
      }

      // Filter out posts hidden from specific section
      if (options.sectionName) {
        allPosts = allPosts.filter(post => {
          const hiddenSections = post.hidden_from_sections || []
          return !hiddenSections.includes(options.sectionName!)
        })
      }

      console.log('Firebase posts fetched:', allPosts.length, 'posts')
      console.log('Sample post:', allPosts[0])

      // Sort by published_at for published posts, created_at for others
      allPosts.sort((a, b) => {
        let aTime, bTime
        
        try {
          aTime = a.published && a.published_at ? 
            (a.published_at?.seconds || new Date(a.published_at).getTime() / 1000) : 
            (a.created_at?.seconds || new Date(a.created_at || 0).getTime() / 1000)
        } catch {
          aTime = 0
        }
        
        try {
          bTime = b.published && b.published_at ? 
            (b.published_at?.seconds || new Date(b.published_at).getTime() / 1000) : 
            (b.created_at?.seconds || new Date(b.created_at || 0).getTime() / 1000)
        } catch {
          bTime = 0
        }
        
        return bTime - aTime // Newest first
      })

      // Apply limit
      if (options.limit && options.limit > 0) {
        allPosts = allPosts.slice(0, options.limit)
      }

      setPosts(allPosts)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch posts')
      console.error('Error fetching Firebase posts:', err)
      setPosts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [options.featured, options.category, options.contentType, options.published, options.limit])

  return {
    posts,
    loading,
    error,
    refetch: fetchPosts
  }
}