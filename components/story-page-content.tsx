"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Play, Volume2 } from "lucide-react"
import { StoryInteractions } from "@/components/story-interactions"
import { StoryAudioPlayer } from "@/components/story-audio-player"
import AudioPlayerModal from "@/components/audio-player-modal"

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
  like_count?: number
}

interface StoryPageContentProps {
  story: BlogPost
}

export function StoryPageContent({ story }: StoryPageContentProps) {
  const [isAudioModalOpen, setIsAudioModalOpen] = useState(false)

  const authorName = story.profiles?.full_name || "AI Storyteller"
  const storyDate = new Date(story.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  const handleAudioPlay = () => {
    if (story.audio_url) {
      setIsAudioModalOpen(true)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to home
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg overflow-hidden">
          {/* Thumbnail Image with Audio Play Button */}
          <div className="relative aspect-video bg-gray-200 dark:bg-gray-800">
            <Image 
              src={story.thumbnail_url || "/images/hero-ai-cinema.webp"} 
              alt={story.title} 
              fill 
              className="object-cover" 
              priority 
            />
            {/* Audio Play Button - Show only if audio exists */}
            {story.audio_url && (
              <div className="absolute inset-0 flex items-center justify-center">
                <StoryAudioPlayer
                  audioUrl={story.audio_url}
                  title={story.title}
                />
              </div>
            )}
          </div>

          <div className="p-8">
            <div className="flex items-center justify-between mb-4">
              <span className="bg-blue-500 text-white text-xs px-3 py-1 rounded-full">AI STORY</span>
              <span className="text-gray-500 dark:text-gray-400 text-sm">{storyDate}</span>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-4 dark:text-white">{story.title}</h1>
            
            {story.excerpt && (
              <p className="text-gray-600 dark:text-gray-400 mb-6">{story.excerpt}</p>
            )}

            <div className="flex items-center mb-8">
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 mr-3"></div>
              <span className="text-gray-700 dark:text-gray-300">By {authorName}</span>
            </div>

            {/* Listen Button - Prominent placement */}
            {story.audio_url && (
              <div className="mb-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Volume2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-3" />
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">Listen to this story</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Experience the story with AI narration</p>
                    </div>
                  </div>
                  <button
                    onClick={handleAudioPlay}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2"
                  >
                    <Play size={18} />
                    Listen Now
                  </button>
                </div>
              </div>
            )}

            <div className="prose dark:prose-invert max-w-none">
              {story.content.split("\n\n").map((paragraph, i) => {
                if (paragraph.startsWith("# ")) {
                  return (
                    <h1 key={i} className="text-2xl font-bold mt-8 mb-4">
                      {paragraph.substring(2)}
                    </h1>
                  )
                }
                if (paragraph.startsWith("## ")) {
                  return (
                    <h2 key={i} className="text-xl font-bold mt-6 mb-3">
                      {paragraph.substring(3)}
                    </h2>
                  )
                }
                return (
                  <p key={i} className="mb-4 text-gray-800 dark:text-gray-200 leading-relaxed">
                    {paragraph}
                  </p>
                )
              })}
            </div>

            {/* Story Interactions - Like, Save, Comments */}
            <StoryInteractions 
              postId={story.id} 
              initialLikeCount={story.like_count || 0}
              title={story.title}
            />

            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800">
              <h3 className="text-xl font-bold mb-4 dark:text-white">Share this story</h3>
              <div className="flex gap-4">
                <button className="bg-[#1877F2] text-white px-4 py-2 rounded-md hover:bg-[#166fe5] transition-colors">
                  Facebook
                </button>
                <button className="bg-[#1DA1F2] text-white px-4 py-2 rounded-md hover:bg-[#1a94da] transition-colors">
                  Twitter
                </button>
                <button className="bg-[#0A66C2] text-white px-4 py-2 rounded-md hover:bg-[#095bb2] transition-colors">
                  LinkedIn
                </button>
                <button className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white px-4 py-2 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Player Modal */}
      {story.audio_url && (
        <AudioPlayerModal
          isOpen={isAudioModalOpen}
          onClose={() => setIsAudioModalOpen(false)}
          audioUrl={story.audio_url}
          title={story.title}
          description={story.excerpt || undefined}
        />
      )}
    </div>
  )
}