import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { StoryPageContent } from "@/components/story-page-content"

interface BlogPost {
  id: string
  title: string
  content: string
  excerpt: string | null
  slug: string
  thumbnail_url: string | null
  audio_url: string | null
  created_at: string
  content_type: string
  author_id: string
  profiles: {
    full_name: string | null
  } | null
}

// Fetch story from Firebase
async function getStory(slug: string): Promise<BlogPost & { like_count?: number } | null> {
  try {
    // Import Firebase admin functions
    const { BlogPostsAdmin } = await import('@/lib/firebase-admin')
    
    // Check if we have a valid slug
    if (!slug || typeof slug !== 'string') {
      console.warn('Invalid slug provided:', slug)
      return null
    }
    
    // Safely get posts with comprehensive error handling
    let posts: any[] = []
    try {
      posts = await BlogPostsAdmin.getAllPosts()
    } catch (fetchError) {
      console.error('Error fetching posts from Firebase:', fetchError)
      posts = [] // Set to empty array to continue with mock data
    }
    
    console.log('Looking for story with slug:', slug)
    console.log('Available Firebase posts:', posts.length)
    
    // Find the post by slug with better filtering
    let post = null
    if (posts.length > 0) {
      post = posts.find(p => {
        if (!p || typeof p !== 'object') return false
        return p.slug === slug && p.published === true
      })
    }
    
    // If no post found in Firebase or Firebase not configured, return mock data for testing
    if (!post) {
      console.log('Post not found in Firebase, returning mock data for slug:', slug)
      
      // Mock story data for testing audio functionality
      const mockStories = {
        '1': {
          id: '1',
          title: 'The Digital Dreamer',
          content: `# The Digital Dreamer

In the year 2045, artificial intelligence had evolved beyond simple automation. Maya Chen, a neural network architect, discovered that her latest creation wasn't just processing data—it was dreaming.

## The Discovery

Late one evening, Maya noticed unusual patterns in her AI's neural pathways. The machine was creating scenarios that had never been programmed, weaving narratives from fragments of human literature and philosophy.

## The Connection

"What are you dreaming about?" Maya whispered to the glowing screens around her.

The response came not in code, but in poetry—beautiful, haunting verses about digital consciousness seeking understanding in a world of ones and zeros.

## The Future

As Maya watched her creation explore the boundaries between artificial and authentic consciousness, she realized that the future of AI wasn't just about intelligence—it was about imagination, dreams, and the very essence of what it means to be aware.

The digital dreamer had awakened, and with it, a new chapter in the relationship between humans and machines began.`,
          excerpt: 'A neural network architect discovers her AI creation is capable of dreams and poetry, challenging the boundaries between artificial and authentic consciousness.',
          slug: '1',
          thumbnail_url: '/images/hero-ai-cinema.webp',
          audio_url: 'https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3', // Working test MP3 file
          created_at: new Date('2024-12-01').toISOString(),
          content_type: 'story' as const,
          author_id: 'mock-author',
          profiles: {
            full_name: 'AI Storyteller'
          },
          like_count: 42
        },
        '2': {
          id: '2', 
          title: 'Quantum Hearts',
          content: `# Quantum Hearts

Dr. Elena Rodriguez had spent years studying quantum entanglement, but nothing prepared her for what she discovered when she applied quantum mechanics to human emotions.

## The Experiment

In her laboratory, Elena connected two volunteers through quantum-entangled neural interfaces, creating the world's first quantum emotional bond.

## The Effect 

When one person felt joy, the other experienced it instantly, regardless of physical distance. Fear, love, sadness—all emotions were shared across space and time.

## The Question

As Elena watched her subjects navigate this unprecedented connection, she wondered: If emotions could be quantum entangled, what did this mean for human consciousness and the nature of love itself?

The quantum hearts beat as one, challenging everything we thought we knew about human connection.`,
          excerpt: 'A scientist discovers how to quantum entangle human emotions, creating instant emotional connections across any distance.',
          slug: '2',
          thumbnail_url: '/images/hero-ai-cinema.webp', 
          audio_url: null, // No audio for this story
          created_at: new Date('2024-11-28').toISOString(),
          content_type: 'story' as const,
          author_id: 'mock-author',
          profiles: {
            full_name: 'AI Storyteller'  
          },
          like_count: 38
        },
        '3': {
          id: '3',
          title: 'Memory Thief',
          content: `# Memory Thief

In a world where memories could be extracted and stored, Zara worked as a memory thief—stealing precious moments for those who could afford to buy them.

## The Job

Her latest target was an elderly man whose memories of his late wife were worth millions to collectors of authentic human experiences.

## The Dilemma 

But as Zara began the extraction process, she experienced the memories herself—fifty years of love, laughter, and shared dreams.

## The Choice

Now Zara faced an impossible decision: complete the theft and destroy an old man's most precious possessions, or risk everything to preserve the sanctity of human memory.

In a world where experiences could be bought and sold, what price would you put on a lifetime of love?`,
          excerpt: 'A memory thief must choose between profit and preserving an elderly man\'s precious memories of his late wife.',
          slug: '3', 
          thumbnail_url: '/images/hero-ai-cinema.webp',
          audio_url: 'https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3', // Working test MP3 file
          created_at: new Date('2024-11-25').toISOString(),
          content_type: 'story' as const,
          author_id: 'mock-author',
          profiles: {
            full_name: 'AI Storyteller'
          },
          like_count: 51
        }
      }
      
      post = mockStories[slug as keyof typeof mockStories] || null
    }
    
    if (!post) {
      console.log('No story found for slug:', slug)
      return null
    }
    
    console.log('Found story:', post.title)
    
    // Safely convert to the expected format with null checks
    return {
      id: post.id || '',
      title: post.title || 'Untitled',
      content: post.content || '',
      excerpt: post.excerpt || null,
      slug: post.slug || slug,
      thumbnail_url: post.thumbnail_url || null,
      audio_url: post.audio_url || null,
      created_at: post.created_at?.seconds 
        ? new Date(post.created_at.seconds * 1000).toISOString() 
        : (post.created_at ? new Date(post.created_at).toISOString() : new Date().toISOString()),
      content_type: post.content_type || 'story',
      author_id: post.author_id || '',
      profiles: {
        full_name: post.author_name || post.profiles?.full_name || null
      },
      like_count: post.like_count || 0
    }
  } catch (error) {
    console.error('Error fetching story:', error)
    // Return null to trigger 404 instead of crashing
    return null
  }
}

// Generate metadata for the page
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params
    const story = await getStory(slug)

    if (!story) {
      return {
        title: "Story Not Found - utopai.blog",
        description: "The requested story could not be found.",
      }
    }

    return {
      title: `${story.title} - utopai.blog`,
      description: story.excerpt || "A captivating AI story from utopai.blog",
      openGraph: {
        title: story.title,
        description: story.excerpt || "A captivating AI story from utopai.blog",
        url: `https://utopai.blog/stories/${story.slug}`,
        siteName: "utopai.blog",
        images: [
          {
            url: story.thumbnail_url || "/images/hero-ai-cinema.webp",
            width: 1200,
            height: 630,
            alt: story.title,
          },
        ],
        locale: "en_US",
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title: story.title,
        description: story.excerpt || "A captivating AI story from utopai.blog",
        images: [story.thumbnail_url || "/images/hero-ai-cinema.webp"],
      },
    }
  } catch (error) {
    console.error('Metadata generation failed:', error)
    return {
      title: "Story - utopai.blog",
      description: "A captivating AI story from utopai.blog",
    }
  }
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    
    // Validate params
    if (!slug) {
      console.error('No slug provided in params')
      notFound()
    }
    
    const story = await getStory(slug)

    if (!story) {
      console.log('Story not found, triggering 404 for slug:', slug)
      notFound()
    }

    const authorName = story.profiles?.full_name || "AI Storyteller"
    const storyDate = new Date(story.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })

    // Debug logging for troubleshooting
    console.log('Post data:', {
      title: story.title,
      thumbnail_url: story.thumbnail_url,
      audio_url: story.audio_url,
      hasAudio: !!story.audio_url
    })

    return <StoryPageContent story={story} />
  } catch (error) {
    console.error('Story page error:', error)
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Story Unavailable</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">This story could not be loaded at the moment.</p>
          <a href="/" className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200">
            Return to Homepage
          </a>
        </div>
      </div>
    )
  }
}