"use client"

import Image from "next/image"
import ReplitModal from "@/components/replit-modal"
import { useState } from "react"
import { useFirebasePosts } from "@/hooks/use-firebase-posts"
import Link from "next/link"
import { StoryActionButtons } from "@/components/story-action-buttons"
import { Share2 } from "lucide-react"

const tools = [
  {
    title: "Replit - Code Anywhere, Anytime",
    description:
      "Zero setup required! Code in 50+ languages, collaborate in real-time, and deploy instantly. Perfect for learning and building projects.",
    category: "Development",
    image: "/placeholder.svg?height=450&width=600",
    features: ["Zero Setup", "Real-time Collaboration", "Instant Deployment"],
    featured: true,
  },
]

export default function BestOfAI() {
  const [replitModalOpen, setReplitModalOpen] = useState(false)
  
  // Fetch AI tools from Firebase - prioritize ai_tool content type
  const { posts: firebaseAiTools, loading: aiToolsLoading } = useFirebasePosts({ 
    published: true,
    contentType: 'ai_tool' // Get specific AI tools
  })
  
  // Also fetch regular tools as fallback
  const { posts: firebaseTools, loading: toolsLoading } = useFirebasePosts({ 
    published: true,
    contentType: 'tool'
  })
  
  // Combine and convert Firebase posts to tool format
  const allFirebaseTools = [...(firebaseAiTools || []), ...(firebaseTools || [])]
  const firebaseToolsConverted = allFirebaseTools.map(post => ({
    title: post.title,
    description: post.excerpt || '',
    category: post.category || 'AI Tool',
    image: post.thumbnail_url || '/placeholder.svg?height=450&width=600',
    features: post.tool_features || post.product_features || ['AI Powered', 'Easy to Use', 'Versatile'],
    featured: post.featured || false,
    firebasePost: post, // Keep reference to original Firebase post
    tool_url: post.tool_url
  }))
  
  // If we have Firebase tools, prioritize them, otherwise use static tools as fallback
  const allTools = firebaseToolsConverted.length > 0 ? [...firebaseToolsConverted, ...tools] : tools

  return (
    <main className="flex flex-col items-center justify-start p-24">
      <h1 className="text-4xl font-bold mb-8">Best AI Tools Collection </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {allTools.map((tool, i) => (
          <div key={i} className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="relative">
              <Image
                src={tool.image || "/placeholder.svg"}
                alt={tool.title}
                width={450}
                height={300}
                className="w-full h-48 object-cover"
              />
            </div>
            <div className="p-6">
              <h3 className="text-xl font-semibold mb-2">{tool.title}</h3>
              <p className="text-gray-600 mb-4 text-sm">{tool.description}</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {tool.features.map((feature, index) => (
                  <span
                    key={index}
                    className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded"
                  >
                    {feature}
                  </span>
                ))}
              </div>
              <div className="space-y-3">
                <div className="flex justify-between gap-3">
                  <button
                    className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline flex-1"
                    onClick={() => {
                      // Use tool_url from Firebase if available
                      if (tool.tool_url) {
                        window.open(tool.tool_url, "_blank")
                      } else if (tool.firebasePost?.tool_url) {
                        window.open(tool.firebasePost.tool_url, "_blank")
                      } else if (i === 0) {
                        window.open("https://replit.com/refer/panappworld", "_blank")
                      } else {
                        alert(`"${tool.title}" will be available soon!`)
                      }
                    }}
                  >
                    Try Free
                  </button>
                  <button
                    className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline flex-1"
                    onClick={() => {
                      // For Firebase posts, navigate to the post page
                      if (tool.firebasePost && tool.firebasePost.slug) {
                        window.open(`/stories/${tool.firebasePost.slug}`, '_blank')
                      } else if (i === 0) {
                        setReplitModalOpen(true)
                      } else {
                        alert(`"${tool.title}" will be available soon!`)
                      }
                    }}
                  >
                    Learn More
                  </button>
                </div>
                
                {/* AI Tool Action Buttons - Like, Comment, Share, Save */}
                {tool.firebasePost ? (
                  <StoryActionButtons
                    postId={tool.firebasePost.id}
                    slug={tool.firebasePost.slug}
                    title={tool.title}
                    description={tool.description || ''}
                    initialLikeCount={0} // AI tools start with 0 likes
                    commentCount={0} // AI tools start with 0 comments
                    size="sm"
                    className="w-full"
                  />
                ) : (
                  <div className="flex items-center justify-between text-gray-500 text-sm">
                    <div className="flex items-center space-x-4">
                      <button className="flex items-center space-x-1 hover:text-blue-600">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                        </svg>
                        <span>0</span>
                      </button>
                      
                      <button className="flex items-center space-x-1 hover:text-blue-600">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                        </svg>
                        <span>0</span>
                      </button>
                      
                      <button className="flex items-center space-x-1 hover:text-blue-600">
                        <Share2 className="w-4 h-4" />
                        <span>Share</span>
                      </button>
                      
                      <button className="flex items-center space-x-1 hover:text-blue-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <ReplitModal 
        isOpen={replitModalOpen} 
        onClose={() => setReplitModalOpen(false)} 
      />
    </main>
  )
}