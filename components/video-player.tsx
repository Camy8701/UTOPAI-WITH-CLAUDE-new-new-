"use client"

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react'

interface VideoPlayerProps {
  videoUrl: string
  thumbnailUrl?: string
  title?: string
  className?: string
  autoplay?: boolean
  muted?: boolean
  controls?: boolean
  showPlayButton?: boolean
  aspectRatio?: 'video' | 'square' | 'landscape'
}

// Helper function to detect video source type
const getVideoSourceType = (url: string) => {
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return 'youtube'
  }
  if (url.includes('vimeo.com')) {
    return 'vimeo'
  }
  if (url.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)) {
    return 'direct'
  }
  // Default to iframe for other sources
  return 'iframe'
}

// Convert YouTube URL to embed format
const getYouTubeEmbedUrl = (url: string) => {
  const videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1]
  return videoId ? `https://www.youtube.com/embed/${videoId}` : url
}

// Convert Vimeo URL to embed format
const getVimeoEmbedUrl = (url: string) => {
  const videoId = url.match(/vimeo\.com\/(\d+)/)?.[1]
  return videoId ? `https://player.vimeo.com/video/${videoId}` : url
}

export function VideoPlayer({
  videoUrl,
  thumbnailUrl,
  title = 'Video',
  className = '',
  autoplay = false,
  muted = true,
  controls = true,
  showPlayButton = true,
  aspectRatio = 'video'
}: VideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const [error, setError] = useState(false)

  const videoSourceType = getVideoSourceType(videoUrl)
  
  // Aspect ratio classes
  const aspectRatioClasses = {
    video: 'aspect-video', // 16:9
    square: 'aspect-square', // 1:1
    landscape: 'aspect-[4/3]' // 4:3
  }

  const handlePlayClick = () => {
    setShowVideo(true)
    setIsPlaying(true)
  }

  const renderVideoPlayer = () => {
    if (error) {
      return (
        <div className="flex items-center justify-center h-full bg-gray-900 text-white">
          <div className="text-center">
            <p className="text-lg mb-2">Unable to load video</p>
            <p className="text-sm text-gray-400">Please check the video URL</p>
          </div>
        </div>
      )
    }

    switch (videoSourceType) {
      case 'youtube':
        return (
          <iframe
            src={`${getYouTubeEmbedUrl(videoUrl)}${autoplay ? '?autoplay=1' : ''}`}
            title={title}
            className="w-full h-full"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onError={() => setError(true)}
          />
        )

      case 'vimeo':
        return (
          <iframe
            src={`${getVimeoEmbedUrl(videoUrl)}${autoplay ? '?autoplay=1' : ''}`}
            title={title}
            className="w-full h-full"
            frameBorder="0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            onError={() => setError(true)}
          />
        )

      case 'direct':
        return (
          <video
            className="w-full h-full object-cover"
            controls={controls}
            autoPlay={autoplay}
            muted={muted}
            onError={() => setError(true)}
          >
            <source src={videoUrl} type="video/mp4" />
            <p>Your browser does not support the video tag.</p>
          </video>
        )

      case 'iframe':
      default:
        return (
          <iframe
            src={videoUrl}
            title={title}
            className="w-full h-full"
            frameBorder="0"
            allow="autoplay; fullscreen"
            allowFullScreen
            onError={() => setError(true)}
          />
        )
    }
  }

  // If no video URL is provided, show thumbnail only
  if (!videoUrl) {
    return thumbnailUrl ? (
      <div className={`relative overflow-hidden ${aspectRatioClasses[aspectRatio]} ${className}`}>
        <Image
          src={thumbnailUrl}
          alt={title}
          fill
          className="object-cover"
          onError={() => setError(true)}
        />
      </div>
    ) : null
  }

  return (
    <div className={`relative overflow-hidden ${aspectRatioClasses[aspectRatio]} ${className}`}>
      {!showVideo ? (
        // Thumbnail with play button overlay
        <div className="relative w-full h-full group cursor-pointer" onClick={handlePlayClick}>
          {thumbnailUrl ? (
            <Image
              src={thumbnailUrl}
              alt={title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setError(true)}
            />
          ) : (
            // Fallback gradient background if no thumbnail
            <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
              <Play className="w-16 h-16 text-white/80" />
            </div>
          )}
          
          {/* Play button overlay */}
          {showPlayButton && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
              <div className="bg-white/90 hover:bg-white rounded-full p-4 transform group-hover:scale-110 transition-all duration-200 shadow-lg">
                <Play className="w-8 h-8 text-gray-900 ml-1" />
              </div>
            </div>
          )}
          
          {/* Video indicator badge */}
          <div className="absolute top-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
            <Play className="w-3 h-3" />
            Video
          </div>
        </div>
      ) : (
        // Video player
        <div className="w-full h-full">
          {renderVideoPlayer()}
        </div>
      )}
    </div>
  )
}

export default VideoPlayer