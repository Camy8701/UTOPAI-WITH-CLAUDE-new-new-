"use client"

import { useEffect, useState, lazy } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { Share2, ArrowRight, MessageCircle, X } from "lucide-react"
import { StoryActionButtons } from "@/components/story-action-buttons"
import { useFirebaseAuth } from "@/components/firebase-auth-provider"
import { useBlogPosts } from "@/hooks/use-blog-posts"
import { useFirebasePosts } from "@/hooks/use-firebase-posts"
import Header from "@/components/header"
import SectionNavigation from "@/components/section-navigation"
import HeroSection from "@/components/hero-section"
import AnimateInView from "@/components/animate-in-view"
import StaggeredGrid from "@/components/staggered-grid"
import AutoScrollCarousel from "@/components/auto-scroll-carousel"
import VideoPlayer from "@/components/video-player"
import AdBanner from "@/components/ad-banner"
import QuizSelection from "@/components/quiz-selection"
import PremiumCard from "@/components/premium-card"
import { getRecentNewsArticles, type NewsArticle } from "@/lib/news-data"
import DigitalProductsCarousel from "@/components/digital-products-carousel"
import ContactModal from "@/components/contact-modal"
import AudioPlayerModal from "@/components/audio-player-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

// Helper function to check if URL is a video
const isVideoUrl = (url: string | null): boolean => {
  if (!url) return false
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi']
  const lowerUrl = url.toLowerCase()
  return videoExtensions.some(ext => lowerUrl.includes(ext)) || lowerUrl.includes('/videos/')
}

// Helper function to render media (image or video) for Featured Collections
const renderCollectionMedia = (post: any) => {
  const mediaUrl = post.thumbnail_url || post.image || "/images/hero-ai-cinema.webp"
  const isVideo = isVideoUrl(mediaUrl)
  
  if (isVideo && mediaUrl !== "/images/hero-ai-cinema.webp") {
    return (
      <VideoPlayer
        url={mediaUrl}
        className="w-full h-full object-cover"
        controls={false}
        muted={true}
        loop={true}
        autoPlay={false}
      />
    )
  }
  
  return (
    <Image
      src={mediaUrl}
      alt={post.title}
      width={600}
      height={400}
      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
      loading="lazy"
      onError={(e) => {
        console.warn('Thumbnail failed for:', post.title);
        e.currentTarget.src = "/images/hero-ai-cinema.webp";
      }}
    />
  )
}

// Lazy load heavy components

// Loading component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
)

interface CarouselImage {
  src: string
  alt: string
}

interface StoryContent {
  title: string
  image: string
  hasStory: boolean
  date: string
  description: string
  content: string
}

export default function Page() {
  const { user } = useFirebaseAuth()
  const [mounted, setMounted] = useState(false)
  
  // Fetch real posts from Firebase database - get ALL published stories
  const { posts: featuredStories, loading: storiesLoading } = useFirebasePosts({ 
    published: true,
    limit: 10 
  })
  
  // Fetch news articles from Firebase
  const { posts: firebaseNews, loading: newsLoading } = useFirebasePosts({
    published: true,
    contentType: 'news',
    limit: 6,
    sectionName: 'news' // Filter out posts hidden from news section
  })
  
  // Fetch AI tools from Firebase  
  const { posts: firebaseTools, loading: firebaseToolsLoading } = useFirebasePosts({
    published: true,
    contentType: 'tool', 
    limit: 6,
    sectionName: 'tools' // Filter out posts hidden from tools section
  })
  
  // Fetch AI tools specifically for homepage Best AI Tools section
  const { posts: firebaseAiTools, loading: aiToolsLoading } = useFirebasePosts({
    published: true,
    contentType: 'ai_tool',
    limit: 12, // Get more to have enough for display
    sectionName: 'best_ai_tools' // Filter out posts hidden from best ai tools section
  })

  // Fetch carousel items
  const { posts: firebaseCarouselItems, loading: carouselLoading } = useFirebasePosts({
    published: true,
    contentType: 'carousel_item',
    limit: 6,
    sectionName: 'featured_carousel'
  })

  // Fetch featured stories
  const { posts: firebaseFeaturedStories, loading: featuredStoriesLoading } = useFirebasePosts({
    published: true, 
    contentType: 'featured_story',
    limit: 8,
    sectionName: 'featured_collection'
  })
  
  const { posts: aiTools, loading: toolsLoading } = useBlogPosts({ 
    section: 'best-ai-tools', 
    limit: 6 
  })
  const [storyModalOpen, setStoryModalOpen] = useState(false)
  const [newsModalOpen, setNewsModalOpen] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null)
  const [selectedStory, setSelectedStory] = useState<StoryContent | null>(null)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [shareContent, setShareContent] = useState({ title: "", url: "", description: "" })
  const [contactModalOpen, setContactModalOpen] = useState(false)
  const [replitModalOpen, setReplitModalOpen] = useState(false)
  const [audioPlayerOpen, setAudioPlayerOpen] = useState(false)
  const [currentAudio, setCurrentAudio] = useState<{url: string, title: string, description?: string} | null>(null)

  const getLondonDate = (daysAgo = 0): string => {
    const now = new Date()
    const londonTime = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000)
    return londonTime.toLocaleDateString("en-GB", {
      timeZone: "Europe/London",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const storyContent = `They say you never really know someone—until they weaponize artificial intelligence against you.

I thought I had seen everything in twenty-two years of friendship. I trusted her with my secrets, my family... my life.

But I never imagined she'd use technology to unravel it all—from the inside.

This is how my best friend used AI to dismantle my marriage, piece by piece—and how I almost let her get away with it.

My name is Sara Martinez. This is my story.`

  const neuralinkStoryContent = `Elena Marole sat in the cold metal chair, the familiar hum of machinery echoing through the sterile laboratory. Her hands, once steady as a surgeon's, now trembled slightly as she reached for the neural interface device. At 34, she had already seen more than most people would in a lifetime, and today would change everything.

Europe in 2035 was not the continent her grandparents had described. The old borders had dissolved into Corporate Zones, each controlled by tech giants who had replaced governments with algorithms and profit margins. The Neuralink Corporation had emerged as the most powerful among them, promising to "unlock human potential" through direct brain-computer interfaces.

Elena had been living under an assumed identity for two years, ever since she'd fled the Mediterranean Corporate Zone. As Dr. Sarah Chen, she worked in underground clinics, helping people remove illegal neural implants – the kind that monitored thoughts and emotions for the Corporate surveillance network.

"You ready for this?" Marcus whispered beside her. He was her contact in the Resistance, a network of hackers and former tech workers who fought against the Corporate control. His own Neuralink implant had been deactivated months ago, leaving a small scar above his left ear – a badge of defiance.

Elena nodded, though fear coursed through her veins. Today's mission was crucial: infiltrate the Neuralink facility in what used to be Berlin, and steal the master encryption keys that would allow the Resistance to disable Corporate surveillance implants en masse.

The plan was elegant in its simplicity. Elena would pose as Dr. Chen seeking employment at the facility. Her forged credentials were flawless, created by the Resistance's best hackers. Once inside, she would use a modified Neuralink device to interface directly with the facility's central computer system.

But there was a catch. To avoid detection, she would need to allow the facility's AI to perform a deep scan of her thoughts and memories. She had spent weeks training with meditation masters and memory architects, learning to hide her true identity in the deepest recesses of her mind.

As Elena approached the facility, its imposing glass and steel structure loomed against the gray sky. Holographic advertisements for Neuralink products floated around the building: "Think Faster, Live Better," "Your Mind, Upgraded," "Join the Connected Future."

Inside, the lobby buzzed with the quiet efficiency of enhanced humans. Employees moved with the synchronized precision that came from neural networking – their implants allowing them to communicate instantly and share processing power.

"Dr. Chen?" A woman in a pristine white lab coat approached her. "I'm Dr. Anna Voss, Head of Neural Integration. We're excited to have you join our team."

Elena forced a smile. "The pleasure is mine. I've followed your work on consciousness mapping for years."

As they walked through the facility, Elena marveled at the technology surrounding her. Brain scans were projected as three-dimensional holograms, and researchers manipulated neural pathways with gesture controls that seemed almost magical.

"This is our crown jewel," Dr. Voss said, leading Elena into a vast chamber filled with server arrays. "The Collective Intelligence Matrix. Every Neuralink user is connected here, sharing processing power and knowledge instantaneously."

Elena's breath caught. This was bigger than she had imagined. The facility wasn't just a research center – it was the central nervous system of Corporate Europe, processing the thoughts and experiences of millions of people.

"For your orientation," Dr. Voss continued, "we'll need to establish a neural link. Just temporary, of course, to ensure you're compatible with our systems."

This was the moment Elena had trained for. She allowed Dr. Voss to attach the neural interface to her temple, feeling the familiar tingle as the device synced with her brain waves.

Immediately, she was flooded with information. Data streams, video feeds, private conversations – all flowing through the network like a digital river. But Elena had learned to navigate these waters. She let her consciousness drift deeper, following the pathways toward the core servers where the encryption keys were stored.

What she found there changed everything.

The encryption keys were just the beginning. Hidden within the network's deepest layers was something far more sinister: Project Convergence. The Corporate Zones weren't just monitoring thoughts – they were slowly rewriting them. Every person with a Neuralink implant was being gradually reprogrammed to accept Corporate rule as natural and necessary.

But there was more. Elena discovered files about her own past, classified documents about her work as a surgeon before the Corporate takeover. They knew exactly who she was.

"Impressive, isn't it?" Dr. Voss's voice echoed in Elena's mind through the neural link. "We've been watching you for quite some time, Elena Marole."

Panic surged through Elena's consciousness, but her training held. She had prepared for this contingency. Instead of trying to flee, she dove deeper into the network, her consciousness spreading across thousands of servers.

"You can't escape, Elena," Dr. Voss's mental voice pursued her. "The network has you now."

But Elena had one advantage the Corporations hadn't anticipated. Her years of working with the Resistance had taught her something the enhanced humans had forgotten: the power of unaugmented human creativity and unpredictability.

Instead of trying to hide or escape, Elena did something unprecedented. She opened her consciousness completely, sharing not just her thoughts but her deepest emotions, her memories of a free Europe, her hopes for a liberated future.

The effect rippled through the network instantly. For the first time in years, millions of connected minds experienced unfiltered human emotion. The carefully constructed programming began to crack as people remembered what they had lost.

Alarms blared throughout the facility as the network began to overload. Elena felt her consciousness being pulled back to her physical body as emergency systems tried to contain the damage.

"What have you done?" Dr. Voss screamed, both aloud and through the failing neural link.

Elena removed the interface device, her hands steady once again. "I reminded them who they used to be."

As she ran through the facility's corridors, Elena could see the effects of her actions. Employees were removing their neural interfaces, confusion and anger replacing their synthetic calm. The Collective Intelligence Matrix was failing as more and more people disconnected.

Outside, chaos was spreading across the Corporate Zones. Years of suppressed memories and emotions were flooding back into millions of minds simultaneously. The careful order of Corporate Europe was collapsing.

Elena made it to the extraction point where Marcus was waiting with a transport. As they flew away from the crumbling Neuralink facility, she could see fires burning across the cityscape – not of destruction, but of celebration.

"Did you get the encryption keys?" Marcus asked.

Elena smiled, holding up a small data device. "Better. I got their humanity back."

In the months that followed, the Corporate Zones fell one by one as people rediscovered their capacity for independent thought and emotion. The neural networks that had been tools of oppression became instruments of liberation, connecting people not through corporate algorithms but through shared human experience.

Elena established a new clinic in liberated Berlin, this time working openly to help people integrate their enhanced capabilities with their recovered humanity. The future was uncertain, but for the first time in years, it belonged to them.

As she worked late one evening, removing a surveillance implant from a young woman who had just awakened to her true self, Elena reflected on the power of human consciousness. Technology could augment the mind, but it could never replace the ineffable spark of human creativity and emotion.

The neural interface on her desk – the same one she had used to infiltrate the Corporate network – sat silent and dark. She had proven that the most powerful technology of all was the unaugmented human spirit, with all its messy, unpredictable, beautiful humanity intact.

Outside her window, the lights of Berlin twinkled like neurons in a vast brain, each one representing a free mind thinking its own thoughts, feeling its own feelings, and dreaming its own dreams. Elena smiled and returned to her work, knowing that tomorrow would bring new challenges, but also new possibilities for human freedom.

The age of Corporate control was ending. The age of human potential was just beginning.

THE END`

  // Static carousel fallback
  const staticCarouselImages: CarouselImage[] = [
    { 
      src: "/images/carousel-1.webp", 
      alt: "utopai.blog and dystopai face split",
      story: {
        id: "neuralink-story",
        title: "NEURALINK 15MIN",
        slug: "neuralink-15min",
        description: "Elena Marole navigates a dystopian Europe in 2035 where Neuralink technology controls society."
      }
    },
    { 
      src: "/images/carousel-2.webp", 
      alt: "utopai.blog and dystopai geometric design",
      story: {
        id: "ai-husband-story", 
        title: "She used AI to steal my husband",
        slug: "she-used-ai-to-steal-my-husband",
        description: "A thrilling story about AI, relationships, and betrayal."
      }
    },
    { 
      src: "/images/carousel-3.webp", 
      alt: "utopai.blog and dystopai eyes close-up",
      story: {
        id: "consciousness-story",
        title: "The Digital Consciousness Awakening", 
        slug: "digital-consciousness-awakening",
        description: "When an AI achieves true consciousness, the world changes forever."
      }
    },
  ]

  // Dynamic carousel images from Firebase with static fallback
  const carouselImages: CarouselImage[] = (() => {
    if (!carouselLoading && firebaseCarouselItems && firebaseCarouselItems.length > 0) {
      return firebaseCarouselItems.map(post => ({
        src: post.thumbnail_url || "/images/carousel-1.webp",
        alt: post.title,
        story: {
          id: post.id || "",
          title: post.title,
          slug: post.slug,
          description: post.excerpt || post.content.substring(0, 150) + "...",
          audio_url: post.audio_url,
          video_url: post.video_url
        }
      }))
    }
    return staticCarouselImages
  })()

  useEffect(() => {
    setMounted(true)
  }, [])


  const handleStoryAction = (story: StoryContent, action: "read" | "listen") => {
    if (action === "read") {
      setSelectedStory(story)
      setStoryModalOpen(true)
    } else if (action === "listen") {
      // Audio functionality requires pre-recorded audio files
      console.log("Audio feature requires pre-recorded files")
    }
  }

  const handleCarouselRead = (story: CarouselImage['story']) => {
    if (!story) return
    
    // Try to find the story in featuredCollections by matching title or id
    const matchingStory = featuredCollections.find(s => 
      s.title === story.title || s.title.includes(story.title.split(' ')[0])
    )
    
    if (matchingStory) {
      if (story.slug && typeof window !== 'undefined') {
        window.open(`/stories/${story.slug}`, '_blank')
      } else {
        setSelectedStory(matchingStory)
        setStoryModalOpen(true)
      }
    }
  }

  const handleCarouselListen = (story: CarouselImage['story']) => {
    if (!story) return
    
    // Check if story has audio URL
    if (story.audio_url && story.audio_url.trim()) {
      setCurrentAudio({
        url: story.audio_url,
        title: story.title,
        description: story.description
      })
      setAudioPlayerOpen(true)
    } else {
      console.log('No audio available for this story')
    }
  }

  const handleNewsRead = (article: NewsArticle) => {
    setSelectedArticle(article)
    setNewsModalOpen(true)
  }

  const handleShare = (title: string, description: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://utopai.blog'
    setShareContent({
      title,
      url: `${origin}/stories/${title.toLowerCase().replace(/\s+/g, "-")}`,
      description,
    })
    setShareModalOpen(true)
  }

  if (!mounted) {
    return <LoadingSpinner />
  }

  const featuredCollections: StoryContent[] = [
    {
      title: "NEURALINK 15MIN",
      image: "/images/neuralink-story.png",
      hasStory: true,
      date: "December 20, 2024",
      description: "Elena Marole navigates a dystopian Europe in 2035 where Neuralink technology controls society.",
      content: neuralinkStoryContent,
    },
    {
      title: "She used AI to steal my husband",
      image: "/images/hero-ai-cinema.webp",
      hasStory: true,
      date: getLondonDate(0),
      description: "A thrilling story about AI, relationships, and betrayal.",
      content: storyContent,
    },
    {
      title: "The Digital Consciousness Awakening",
      image: "/ai-consciousness-story.png",
      hasStory: true,
      date: getLondonDate(2),
      description: "When an AI achieves true consciousness, the world changes forever.",
      content: "A compelling story about artificial consciousness...",
    },
    {
      title: "Love in the Age of Algorithms",
      image: "/ai-love-algorithm-story.png",
      hasStory: true,
      date: getLondonDate(4),
      description: "Two AIs discover love in a world of pure logic and data.",
      content: "An emotional journey through digital romance...",
    },
    {
      title: "The Last Human Programmer",
      image: "/last-programmer-story.png",
      hasStory: true,
      date: getLondonDate(6),
      description: "In a world where AI writes all code, one programmer fights to stay relevant.",
      content: "A story of human resilience in an AI-dominated world...",
    },
    {
      title: "The Empathy Engine",
      image: "/empathy-engine-story.png",
      hasStory: true,
      date: getLondonDate(10),
      description: "An AI designed to understand human emotions becomes too human for its own good.",
      content: "A touching tale of artificial empathy...",
    },
  ]

  // AI Tools data with dates - Replit is most recent
  const staticAiTools = [
    {
      title: "Replit - Code Anywhere, Anytime",
      description:
        "Zero setup required! Code in 50+ languages, collaborate in real-time, and deploy instantly. Perfect for learning and building projects.",
      category: "Development",
      image: "/placeholder.svg?height=450&width=600",
      features: ["Zero Setup", "Real-time Collaboration", "Instant Deployment"],
      featured: true,
      date: getLondonDate(0), // Most recent
    },
  ]

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <Header />

      {/* Section Navigation */}
      <SectionNavigation />

      {/* Hero Section */}
      <HeroSection />

      {/* Main Content */}
      <main>
        {/* Featured Content - Hero Image with Buttons */}
        <AnimateInView className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="relative aspect-video overflow-hidden rounded-lg group">
            {(() => {
              // SAFE HERO LOGIC - Guaranteed to never break
              const FALLBACK_IMAGE = "/images/hero-ai-cinema.webp";
              const FALLBACK_TITLE = "My Best Friend Used AI to Steal My Husband";
              const FALLBACK_DESCRIPTION = "A thrilling story of betrayal, technology, and the fight for love";
              
              let heroImage = FALLBACK_IMAGE;
              let heroTitle = FALLBACK_TITLE;
              let heroDescription = FALLBACK_DESCRIPTION;
              let heroStory = null;
              
              // Safe Firebase data access
              try {
                if (!storiesLoading && featuredStories && Array.isArray(featuredStories) && featuredStories.length > 0) {
                  console.log('Looking for hero posts in:', featuredStories.length, 'stories');
                  console.log('Content types available:', featuredStories.map(p => p.content_type));
                  
                  const heroPost = featuredStories.find(post => 
                    post && 
                    post.content_type === 'hero' && 
                    post.published === true
                  );
                  
                  console.log('Hero post found:', heroPost ? heroPost.title : 'None');
                  if (heroPost) {
                    console.log('Hero post data:', {
                      thumbnail_url: heroPost.thumbnail_url,
                      video_url: heroPost.video_url,
                      content_type: heroPost.content_type
                    });
                  }
                  
                  if (heroPost) {
                    // Only update if valid data exists
                    if (heroPost.thumbnail_url && typeof heroPost.thumbnail_url === 'string' && heroPost.thumbnail_url.trim()) {
                      heroImage = heroPost.thumbnail_url.trim();
                    }
                    if (heroPost.title && typeof heroPost.title === 'string' && heroPost.title.trim()) {
                      heroTitle = heroPost.title.trim();
                    }
                    if (heroPost.excerpt && typeof heroPost.excerpt === 'string' && heroPost.excerpt.trim()) {
                      heroDescription = heroPost.excerpt.trim();
                    }
                    heroStory = heroPost;
                  }
                }
              } catch (error) {
                console.warn('Safe hero fallback activated:', error);
                // Already using fallback values
              }
              
              return (
                <>
                  {(() => {
                    // Check for video URL first, then check if thumbnail_url is a video file
                    const videoUrl = heroStory?.video_url;
                    const thumbnailUrl = heroStory?.thumbnail_url;
                    
                    // Determine if we have a video to display
                    const hasVideo = !!(videoUrl || (thumbnailUrl && (
                      thumbnailUrl.includes('/videos/') || 
                      thumbnailUrl.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)
                    )));
                    
                    const finalVideoUrl = videoUrl || (thumbnailUrl && (
                      thumbnailUrl.includes('/videos/') || 
                      thumbnailUrl.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)
                    ) ? thumbnailUrl : null);
                    
                    console.log('🎥 Hero video check details:', {
                      hasVideo,
                      videoUrl,
                      thumbnailUrl,
                      finalVideoUrl,
                      'heroStory_video_url': heroStory?.video_url,
                      'heroStory_thumbnail_url': heroStory?.thumbnail_url,
                      'videoUrl_type': typeof videoUrl,
                      'thumbnailUrl_type': typeof thumbnailUrl
                    });
                    
                    return hasVideo && finalVideoUrl ? (
                      <VideoPlayer
                        videoUrl={finalVideoUrl}
                        thumbnailUrl={!videoUrl && hasVideo ? undefined : heroImage} // Use video as thumbnail if no separate thumbnail
                        title={heroTitle}
                        className="w-full h-full"
                        showPlayButton={true}
                        aspectRatio="landscape"
                      />
                    ) : (
                    <Image
                      src={heroImage}
                      alt={heroTitle}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      priority
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
                      onError={(e) => {
                        console.warn('Image failed, using fallback');
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                    );
                  })()}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>

                  {/* Title Overlay */}
                  <div className="absolute bottom-32 left-8 right-8 text-center">
                    <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 drop-shadow-2xl">
                      {heroTitle}
                    </h1>
                    <p className="text-lg md:text-xl text-gray-200 drop-shadow-lg">
                      {heroDescription}
                    </p>
                  </div>
                </>
              );
            })()}

                  {/* Action Buttons */}
                  <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-4">
                    <motion.button
                      className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-2xl"
                      whileHover={{ scale: 1.05, y: -2, boxShadow: "0 20px 40px rgba(59, 130, 246, 0.4)" }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => {
                        // Safe story access using the same logic as above
                        let targetStory = featuredCollections[0]; // Default fallback
                        
                        try {
                          if (!storiesLoading && featuredStories && Array.isArray(featuredStories) && featuredStories.length > 0) {
                            const heroPost = featuredStories.find(post => 
                              post && post.content_type === 'hero' && post.published === true
                            );
                            if (heroPost) {
                              targetStory = heroPost;
                            }
                          }
                        } catch (error) {
                          console.warn('Read button using fallback story:', error);
                        }
                        
                        if (typeof window !== 'undefined') {
                          if (targetStory && targetStory.slug) {
                            console.log('Opening story with slug:', targetStory.slug)
                            window.open(`/stories/${targetStory.slug}`, '_blank')
                          } else {
                            // Fallback to modal for static content
                            console.log('Using modal for story')
                            setSelectedStory(targetStory)
                            setStoryModalOpen(true)
                          }
                        }
                      }}
                    >
                      Read
                    </motion.button>

                    <motion.button
                      className="bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-2xl"
                      whileHover={{ scale: 1.05, y: -2, boxShadow: "0 20px 40px rgba(239, 68, 68, 0.4)" }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => {
                        // Safe audio access
                        let targetStory = featuredCollections[0]; // Default fallback
                        
                        try {
                          if (!storiesLoading && featuredStories && Array.isArray(featuredStories) && featuredStories.length > 0) {
                            const heroPost = featuredStories.find(post => 
                              post && post.content_type === 'hero' && post.published === true
                            );
                            if (heroPost && heroPost.audio_url && heroPost.audio_url.trim()) {
                              // Use Firebase audio if available
                              setCurrentAudio({
                                url: heroPost.audio_url.trim(),
                                title: heroPost.title || 'Hero Story',
                                description: heroPost.excerpt || heroPost.description || 'Listen to this story'
                              });
                              setAudioPlayerOpen(true);
                              return;
                            }
                          }
                        } catch (error) {
                          console.warn('Listen button using fallback:', error);
                        }
                        
                        // Fallback to static story action
                        handleStoryAction(targetStory, "listen");
                      }}
                    >
                      Listen
                    </motion.button>
                  </div>
            </div>
        </AnimateInView>

        {/* Ad Banner */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <AdBanner direction="right-to-left" />
        </div>

        {/* Recent Winners Carousel */}
        <section
          className="py-16 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800"
          id="featured-stories"
        >
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h2 className="text-3xl font-bold dark:text-white mb-2">Featured AI Fictions</h2>
                  <p className="text-gray-600 dark:text-gray-300">Curated collection of outstanding AI narratives</p>
                </div>
              </div>
              <AutoScrollCarousel 
                images={carouselImages} 
                speed={30} 
                onReadClick={handleCarouselRead}
                onListenClick={handleCarouselListen}
              />
            </div>
          </AnimateInView>
        </section>

        {/* Featured Collections */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800" id="featured-collections">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold dark:text-white mb-4">Featured Collection</h2>
                <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                  Discover captivating AI fictions that push the boundaries of creativity and imagination
                </p>
              </div>

              <StaggeredGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" delay={0.2}>
                {(() => {
                  // Use Firebase featured stories first, then regular stories, then static fallback
                  let postsToShow = featuredCollections.slice(0, 6); // Default fallback
                  
                  // Check Firebase featured stories first
                  if (!featuredStoriesLoading && firebaseFeaturedStories && firebaseFeaturedStories.length > 0) {
                    postsToShow = firebaseFeaturedStories.slice(0, 6);
                    console.log('Featured Collection showing:', firebaseFeaturedStories.length, 'Firebase featured stories');
                  }
                  // Fallback to regular Firebase stories if no featured stories
                  else if (!storiesLoading && featuredStories && Array.isArray(featuredStories) && featuredStories.length > 0) {
                    // Filter and sort Firebase posts - get latest 6 published stories 
                    const latestStories = featuredStories
                      .filter(post => {
                        if (!post || !post.published || post.content_type === 'hero') return false;
                        
                        // Check if post is hidden from Featured Collection section
                        if (post.hidden_from_sections && Array.isArray(post.hidden_from_sections)) {
                          return !post.hidden_from_sections.includes('featured_collection');
                        }
                        
                        return true;
                      }) // Exclude hero posts and hidden posts from collection
                      .sort((a, b) => {
                        // Sort by published_at or created_at, most recent first
                        const dateA = a.published_at?.seconds || a.created_at?.seconds || 0;
                        const dateB = b.published_at?.seconds || b.created_at?.seconds || 0;
                        return dateB - dateA;
                      })
                      .slice(0, 6);
                    
                    if (latestStories.length > 0) {
                      postsToShow = latestStories;
                      console.log('Featured Collection showing:', latestStories.length, 'regular Firebase posts');
                    }
                  }
                  
                  return postsToShow.map((post, i) => (
                    <PremiumCard
                      key={post.id || `static-${i}`}
                      variant="story"
                      className="group cursor-pointer overflow-hidden h-[650px] flex flex-col"
                    >
                      {/* Image section */}
                      <div className="relative overflow-hidden w-full h-64" style={{ aspectRatio: "3/2" }}>
                        {renderCollectionMedia(post)}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        
                        {/* Category badge */}
                        <div className="absolute top-4 left-4">
                          <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                            {post.category || 'AI Fiction'}
                          </span>
                        </div>
                        
                        {(post.featured || !post.id) && (
                          <div className="absolute top-4 right-4">
                            <span className="bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
                              ⭐ Featured
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content section */}
                      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-2">
                            <span>📅 {post.published_at ? new Date(post.published_at.seconds * 1000).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric' 
                            }) : post.created_at ? new Date(post.created_at).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric' 
                            }) : post.date}</span>
                            {(post.read_time || post.hasStory) && (
                              <>
                                <span>•</span>
                                <span>⏱️ {post.read_time || '15'} min read</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-xl font-bold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors dark:text-white mb-3">
                            {post.title}
                          </h3>
                          <p className="text-gray-600 dark:text-gray-300 line-clamp-3">
                            {post.excerpt || post.description}
                          </p>
                          
                          {/* Stats */}
                          {(post.comment_count && post.comment_count > 0) && (
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
                              <span>💬 {post.comment_count} comment{post.comment_count === 1 ? '' : 's'}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-3 flex-wrap pt-4">
                          <motion.button
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg flex-1"
                            whileHover={{ scale: 1.05, y: -2, boxShadow: "0 10px 25px rgba(59, 130, 246, 0.3)" }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => {
                              // Navigate to post or open modal - handle both database posts and static content
                              if (post.slug && typeof window !== 'undefined') {
                                console.log('Opening story with slug:', post.slug)
                                window.open(`/stories/${post.slug}`, '_blank')
                              } else {
                                // For static content, show modal or create dynamic story page
                                console.log('No slug found, opening modal for:', post.title)
                                setSelectedStory(post)
                                setStoryModalOpen(true)
                              }
                            }}
                          >
                            Read
                          </motion.button>

                          <motion.button
                            className="bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-xl font-medium shadow-lg"
                            whileHover={{ scale: 1.05, y: -2, boxShadow: "0 10px 25px rgba(239, 68, 68, 0.3)" }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => {
                              // Debug: log the post to see audio_url
                              console.log('Post data:', post)
                              console.log('Audio URL:', post.audio_url)
                              
                              // Check if post has audio file first
                              if (post.audio_url && post.audio_url.trim()) {
                                setCurrentAudio({
                                  url: post.audio_url,
                                  title: post.title,
                                  description: post.excerpt || 'Listen to this story'
                                })
                                setAudioPlayerOpen(true)
                              } else {
                                console.log('No audio URL found')
                              }
                            }}
                          >
                            Listen
                          </motion.button>

                          {/* Story Action Buttons - Like, Comment, Share, Save */}
                          {/* Only show action buttons for real database posts, not static content */}
                          {post.id && (
                            <StoryActionButtons
                              postId={post.id}
                              slug={post.slug}
                              title={post.title}
                              description={post.excerpt || post.description || ''}
                              initialLikeCount={post.like_count || 0}
                              commentCount={post.comment_count || 0}
                              size="sm"
                              className="w-full mt-2"
                            />
                          )}
                          {/* For static posts, show limited actions */}
                          {!post.id && (
                            <div className="flex gap-2 justify-center mt-2">
                              <motion.button
                                className="flex items-center gap-2 px-3 py-2 text-sm rounded-xl font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600 shadow-md transition-all duration-200"
                                whileHover={{ scale: 1.05, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => {
                                  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://utopai.blog'}/stories/${post.title.toLowerCase().replace(/\s+/g, "-")}`
                                  if (navigator.share) {
                                    navigator.share({
                                      title: post.title,
                                      text: post.description,
                                      url: shareUrl
                                    })
                                  } else {
                                    navigator.clipboard.writeText(shareUrl)
                                    alert('Link copied to clipboard!')
                                  }
                                }}
                              >
                                <Share2 className="h-3 w-3" />
                                <span>Share</span>
                              </motion.button>
                            </div>
                          )}
                        </div>
                      </div>
                    </PremiumCard>
                  ));
                })()}
              </StaggeredGrid>

              <div className="mt-16 text-center">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/collections"
                    className="inline-flex items-center gap-3 text-blue-600 dark:text-blue-400 font-semibold hover:text-green-600 dark:hover:text-green-400 transition-colors"
                  >
                    <span>Explore All Stories</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ repeat: Number.POSITIVE_INFINITY, duration: 1.5, ease: "easeInOut" }}
                    >
                      <ArrowRight size={20} />
                    </motion.span>
                  </Link>
                </motion.div>
              </div>
            </div>
          </AnimateInView>
        </section>

        {/* Digital Products Section */}
        <section className="py-16 bg-white dark:bg-gray-900" id="digital-products">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold dark:text-white mb-4">Digital Products</h2>
                <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                  Discover premium digital products crafted to enhance your AI journey
                </p>
              </div>
              <DigitalProductsCarousel />
            </div>
          </AnimateInView>
        </section>

        {/* Best AI Tools Section */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800" id="best-ai-tools">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h2 className="text-3xl font-bold dark:text-white mb-2">Best AI Tools</h2>
                  <p className="text-gray-600 dark:text-gray-300">
                    Discover the most innovative AI tools and solutions
                  </p>
                </div>
                <Link
                  href="/best-of-ai"
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors relative group"
                >
                  View all tools
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400 transition-all duration-300 group-hover:w-full"></span>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {(() => {
                  // Prioritize Firebase AI tools, fallback to static and regular tools
                  let toolsToShow: any[] = [];
                  
                  if (!aiToolsLoading && firebaseAiTools && firebaseAiTools.length > 0) {
                    // Use Firebase AI tools first
                    const firebaseAiToolsConverted = firebaseAiTools.map(post => ({
                      title: post.title,
                      description: post.excerpt || '',
                      category: post.category || 'AI Tool',
                      image: post.thumbnail_url || '/placeholder.svg?height=450&width=600',
                      features: post.tool_features || post.product_features || ['AI Powered', 'Easy to Use', 'Versatile'],
                      featured: post.featured || false,
                      date: post.created_at ? new Date(post.created_at.seconds * 1000).toLocaleDateString() : 'Recent',
                      firebasePost: post, // Keep reference to original post for navigation
                      tool_url: post.tool_url
                    }));
                    toolsToShow = firebaseAiToolsConverted.slice(0, 6);
                  }
                  
                  // If we don't have enough Firebase AI tools, supplement with regular Firebase tools
                  if (toolsToShow.length < 6 && !firebaseToolsLoading && firebaseTools) {
                    const firebaseToolsConverted = firebaseTools.map(post => ({
                      title: post.title,
                      description: post.excerpt || '',
                      category: post.category || 'AI Tool',
                      image: post.thumbnail_url || '/placeholder.svg?height=450&width=600',
                      features: post.product_features || ['AI Powered', 'Easy to Use', 'Versatile'],
                      featured: post.featured || false,
                      date: post.created_at ? new Date(post.created_at.seconds * 1000).toLocaleDateString() : 'Recent',
                      firebasePost: post // Keep reference to original post for navigation
                    }));
                    const remainingSlots = 6 - toolsToShow.length;
                    toolsToShow = [...toolsToShow, ...firebaseToolsConverted.slice(0, remainingSlots)];
                  }
                  
                  // Final fallback to static tools if still not enough
                  if (toolsToShow.length < 6) {
                    const remainingSlots = 6 - toolsToShow.length;
                    toolsToShow = [...toolsToShow, ...staticAiTools.slice(0, remainingSlots)];
                  }
                  
                  return toolsToShow.slice(0, 6);
                })().map((tool, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-lg shadow-md overflow-hidden dark:bg-gray-800 h-[500px] flex flex-col"
                  >
                    <div className="relative h-48 overflow-hidden">
                      {tool.firebasePost?.video_url ? (
                        <VideoPlayer
                          videoUrl={tool.firebasePost.video_url}
                          thumbnailUrl={tool.firebasePost.thumbnail_url || undefined}
                          title={tool.title}
                          className="w-full h-full"
                          showPlayButton={true}
                          aspectRatio="landscape"
                        />
                      ) : tool.firebasePost?.thumbnail_url ? (
                        <Image
                          src={tool.firebasePost.thumbnail_url}
                          alt={tool.title}
                          width={600}
                          height={200}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                          <div className="w-8 h-8 border-2 border-gray-400 dark:border-gray-500 rounded flex items-center justify-center">
                            <div className="w-4 h-4 border border-gray-400 dark:border-gray-500"></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-3">
                        <span className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full px-3 py-1 text-sm font-medium">
                          {tool.category}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{tool.date}</span>
                      </div>
                      <h2 className="text-xl font-semibold mb-3 dark:text-white">{tool.title}</h2>
                      <p className="text-gray-700 dark:text-gray-300 text-sm mb-4 flex-1">{tool.description}</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {tool.features.map((feature, index) => (
                          <span
                            key={index}
                            className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full px-3 py-1 text-sm"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                      <div className="space-y-3 mt-auto">
                        <div className="flex gap-3">
                          <button
                            className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg flex-1"
                            onClick={() => {
                              if (typeof window !== 'undefined') {
                                // Use tool_url from Firebase if available, otherwise fallback to hardcoded URLs
                                if (tool.tool_url) {
                                  window.open(tool.tool_url, "_blank")
                                } else if (tool.firebasePost?.tool_url) {
                                  window.open(tool.firebasePost.tool_url, "_blank")
                                } else {
                                  // Fallback to hardcoded URLs for static tools
                                  if (i === 0) {
                                    window.open("https://replit.com/refer/panappworld", "_blank")
                                  } else if (i === 1) {
                                    window.open("https://chat.openai.com", "_blank")
                                  } else if (i === 2) {
                                    window.open("https://midjourney.com", "_blank")
                                  } else if (i === 3) {
                                    window.open("https://github.com/features/copilot", "_blank")
                                  } else if (i === 4) {
                                    window.open("https://openai.com/dall-e-2", "_blank")
                                  } else if (i === 5) {
                                    window.open("https://synthesia.io", "_blank")
                                  }
                                }
                              }
                            }}
                          >
                            Try Free
                          </button>
                          <button
                            className="bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded-lg flex-1"
                            onClick={() => {
                              // For Firebase posts, navigate to the post page
                              if (tool.firebasePost && tool.firebasePost.slug && typeof window !== 'undefined') {
                                window.open(`/stories/${tool.firebasePost.slug}`, '_blank')
                              } else if (i === 0) {
                                // Special case for Replit
                                setReplitModalOpen(true)
                              } else {
                                // Create a simple info display for static tools
                                const toolInfo = `${tool.title}\n\n${tool.description}\n\nFeatures:\n${tool.features.join("\n• ")}`
                                if (confirm(`${toolInfo}\n\nWould you like to visit their website?`) && typeof window !== 'undefined') {
                                  // Use tool_url if available, otherwise fallback to hardcoded
                                  if (tool.tool_url) {
                                    window.open(tool.tool_url, "_blank")
                                  } else {
                                    if (i === 1) window.open("https://chat.openai.com", "_blank")
                                    else if (i === 2) window.open("https://midjourney.com", "_blank")
                                    else if (i === 3) window.open("https://github.com/features/copilot", "_blank")
                                    else if (i === 4) window.open("https://openai.com/dall-e-2", "_blank")
                                    else if (i === 5) window.open("https://synthesia.io", "_blank")
                                  }
                                }
                              }
                            }}
                          >
                            Read
                          </button>
                        </div>

                        {/* AI Tool Action Buttons - Like, Comment, Share, Save */}
                        {/* Show full action buttons for Firebase tools, limited actions for static tools */}
                        {tool.firebasePost ? (
                          <StoryActionButtons
                            postId={tool.firebasePost.id}
                            slug={tool.firebasePost.slug}
                            title={tool.title}
                            description={tool.description || ''}
                            initialLikeCount={0} // AI tools start with 0 likes
                            commentCount={0} // AI tools start with 0 comments
                            size="sm"
                            className="w-full mt-2"
                          />
                        ) : (
                          <div className="flex gap-2 justify-start">
                            <motion.button
                              className="flex items-center gap-2 px-2 py-1 text-xs rounded-xl font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600 shadow-md transition-all duration-200"
                              whileHover={{ scale: 1.05, y: -2 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://utopai.blog'}/best-of-ai`
                                if (navigator.share) {
                                  navigator.share({
                                    title: tool.title,
                                    text: tool.description,
                                    url: shareUrl
                                  })
                                } else {
                                  navigator.clipboard.writeText(shareUrl)
                                  alert('Link copied to clipboard!')
                                }
                              }}
                            >
                              <Share2 className="h-3 w-3" />
                              <span>Share</span>
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-16 text-center">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/best-of-ai"
                    className="inline-flex items-center gap-3 text-green-600 dark:text-green-400 font-semibold hover:text-green-700 dark:hover:text-green-300 transition-colors"
                  >
                    <span>Explore all AI tools</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ repeat: Number.POSITIVE_INFINITY, duration: 1.5, ease: "easeInOut" }}
                    >
                      <ArrowRight size={20} />
                    </motion.span>
                  </Link>
                </motion.div>
              </div>
            </div>
          </AnimateInView>
        </section>

        {/* News & Articles Section */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800" id="news-articles">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h2 className="text-3xl font-bold dark:text-white mb-2">News & Articles</h2>
                  <p className="text-gray-600 dark:text-gray-300">Latest insights and updates from the AI world</p>
                </div>
                <Link
                  href="/news"
                  className="text-sm font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors relative group"
                >
                  View all news
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-purple-600 dark:bg-purple-400 transition-all duration-300 group-hover:w-full"></span>
                </Link>
              </div>

              <StaggeredGrid
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                delay={0.1}
                staggerDelay={0.05}
              >
                {(() => {
                  // Convert Firebase news to NewsArticle format with audio support
                  const firebaseArticles = firebaseNews.map(post => ({
                    id: parseInt(post.id || '0'),
                    firebaseId: post.id || '', // Keep original Firebase ID for actions
                    title: post.title,
                    excerpt: post.excerpt || '',
                    content: post.content,
                    category: post.category || 'Industry News',
                    date: post.created_at ? new Date(post.created_at.seconds * 1000).toLocaleDateString() : 'Recent',
                    author: post.author || 'AI Blog Team',
                    image: post.thumbnail_url || '/images/ai-news-default.webp',
                    readTime: `${post.read_time || 5} min read`,
                    audio_url: post.audio_url || null, // Add audio support for Firebase news
                    slug: post.slug || undefined // Keep slug for navigation
                  }))
                  
                  // Combine Firebase and static articles, then take latest 6
                  const allNewsArticles = [...firebaseArticles, ...getRecentNewsArticles(6)]
                  return allNewsArticles.slice(0, 6)
                })().map((article, i) => (
                  <PremiumCard key={i} variant="news" className="group overflow-hidden h-[500px] flex flex-col">
                    <div className="relative overflow-hidden aspect-[4/3] h-48">
                      <Image
                        src={article.image || "/placeholder.svg"}
                        alt={article.title}
                        width={600}
                        height={450}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
                        <div className="bg-purple-500 text-white rounded-full px-3 py-1 text-xs font-semibold">
                          {article.category}
                        </div>
                        <div className="text-white text-xs bg-black/50 rounded-full px-2 py-1">📅 {article.date}</div>
                      </div>
                    </div>
                    <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors dark:text-white line-clamp-2">
                          {article.title}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-300 line-clamp-3">{article.excerpt}</p>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                          By {article.author} • {article.readTime}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {/* Read and Listen Buttons */}
                        <div className="flex gap-3">
                          <motion.button
                            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg flex-1"
                            whileHover={{ 
                              scale: 1.05, 
                              y: -2, 
                              boxShadow: "0 10px 25px rgba(147, 51, 234, 0.3)" 
                            }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => handleNewsRead(article)}
                          >
                            Read
                          </motion.button>

                          <motion.button
                            className="bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-xl font-medium shadow-lg"
                            whileHover={{ 
                              scale: 1.05, 
                              y: -2, 
                              boxShadow: "0 10px 25px rgba(239, 68, 68, 0.3)" 
                            }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => {
                              // Check if article has audio file
                              if (article.audio_url && article.audio_url.trim()) {
                                setCurrentAudio({
                                  url: article.audio_url,
                                  title: article.title,
                                  description: article.excerpt || 'Listen to this article'
                                })
                                setAudioPlayerOpen(true)
                              } else {
                                console.log('No audio URL found for news article')
                              }
                            }}
                          >
                            Listen
                          </motion.button>
                        </div>
                        
                        {/* News Article Action Buttons - Like, Comment, Share, Save */}
                        {/* Show full action buttons for Firebase posts, limited actions for static articles */}
                        {article.firebaseId ? (
                          <StoryActionButtons
                            postId={article.firebaseId}
                            slug={article.slug}
                            title={article.title}
                            description={article.excerpt || ''}
                            initialLikeCount={0} // News articles start with 0 likes
                            commentCount={0} // News articles start with 0 comments
                            size="sm"
                            className="w-full mt-2"
                          />
                        ) : (
                          <div className="flex gap-2 justify-start">
                            <motion.button
                              className="flex items-center gap-2 px-2 py-1 text-xs rounded-xl font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600 shadow-md transition-all duration-200"
                              whileHover={{ scale: 1.05, y: -2 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://utopai.blog'}/news`
                                if (navigator.share) {
                                  navigator.share({
                                    title: article.title,
                                    text: article.excerpt,
                                    url: shareUrl
                                  })
                                } else {
                                  navigator.clipboard.writeText(shareUrl)
                                  alert('Link copied to clipboard!')
                                }
                              }}
                            >
                              <Share2 className="h-3 w-3" />
                              <span>Share</span>
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </div>
                  </PremiumCard>
                ))}
              </StaggeredGrid>

              <div className="mt-16 text-center">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/news"
                    className="inline-flex items-center gap-3 text-purple-600 dark:text-purple-400 font-semibold hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
                  >
                    <span>Explore all news & articles</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ repeat: Number.POSITIVE_INFINITY, duration: 1.5, ease: "easeInOut" }}
                    >
                      <ArrowRight size={20} />
                    </motion.span>
                  </Link>
                </motion.div>
              </div>
            </div>
          </AnimateInView>
        </section>

        {/* AI Quiz Section */}
        <section className="py-16 bg-white dark:bg-gray-900" id="ai-quiz">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <QuizSelection />
            </div>
          </AnimateInView>
        </section>

        {/* Action Buttons Section */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800" id="action-buttons">
          <AnimateInView>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold dark:text-white mb-4">Connect With Us</h2>
                <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                  Get in touch, support our work, or follow our latest content
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
                {/* Contact Us Button */}
                <motion.button
                  className="bg-blue-600 hover:bg-blue-700 text-white p-8 rounded-2xl shadow-lg text-center group"
                  whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(59, 130, 246, 0.3)" }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setContactModalOpen(true)}
                >
                  <div className="text-4xl mb-4">📧</div>
                  <h3 className="text-xl font-bold mb-2">Contact Us</h3>
                  <p className="text-blue-100 group-hover:text-white transition-colors">Get in touch with our team</p>
                </motion.button>

                {/* Support Us Button */}
                <motion.button
                  className="bg-green-600 hover:bg-green-700 text-white p-8 rounded-2xl shadow-lg text-center group"
                  whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(34, 197, 94, 0.3)" }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.open("https://ko-fi.com/utopai", "_blank")
                    }
                  }}
                >
                  <div className="text-4xl mb-4">☕</div>
                  <h3 className="text-xl font-bold mb-2">Support Us</h3>
                  <p className="text-green-100 group-hover:text-white transition-colors">Help us create more content</p>
                </motion.button>

                {/* YouTube Button */}
                <motion.button
                  className="bg-red-600 hover:bg-red-700 text-white p-8 rounded-2xl shadow-lg text-center group"
                  whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(239, 68, 68, 0.3)" }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.open("https://www.youtube.com/channel/UC6D5mUGNBRB80j_5A-QkazA", "_blank")
                    }
                  }}
                >
                  <div className="text-4xl mb-4">📺</div>
                  <h3 className="text-xl font-bold mb-2">YouTube</h3>
                  <p className="text-red-100 group-hover:text-white transition-colors">Watch our latest videos</p>
                </motion.button>
              </div>
            </div>
          </AnimateInView>
        </section>
      </main>

      {/* Lazy loaded components */}
      {mounted && (
        <>
          <ContactModal isOpen={contactModalOpen} onClose={() => setContactModalOpen(false)} />
          {currentAudio && (
            <AudioPlayerModal
              isOpen={audioPlayerOpen}
              onClose={() => {
                setAudioPlayerOpen(false)
                setCurrentAudio(null)
              }}
              audioUrl={currentAudio.url}
              title={currentAudio.title}
              description={currentAudio.description}
            />
          )}
          
          {/* News Article Modal */}
          <Dialog open={newsModalOpen} onOpenChange={() => setNewsModalOpen(false)}>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-slate-900 border-slate-700">
              <DialogHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1 pr-4">
                    <Badge className="mb-3 bg-purple-600 hover:bg-purple-700">{selectedArticle?.category}</Badge>
                    <DialogTitle className="text-2xl font-bold text-white mb-4 leading-tight">
                      {selectedArticle?.title}
                    </DialogTitle>
                    <div className="flex items-center gap-4 text-sm text-gray-400 mb-6">
                      <span>{selectedArticle?.date}</span>
                      <span>by {selectedArticle?.author}</span>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setNewsModalOpen(false)} 
                    className="text-gray-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </DialogHeader>

              {selectedArticle && (
                <div className="space-y-6">
                  <div className="relative overflow-hidden rounded-lg">
                    <Image
                      src={selectedArticle.image || "/placeholder.svg"}
                      alt={selectedArticle.title}
                      width={800}
                      height={400}
                      className="w-full h-64 object-cover"
                    />
                  </div>

                  <div
                    className="prose prose-invert max-w-none text-gray-300"
                    dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
                  />
                </div>
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  )
}
