"use client"

import { useState, useEffect } from "react"
import { Play, Pause } from "lucide-react"
import { motion } from "framer-motion"

interface StoryAudioPlayerProps {
  audioUrl: string
  title: string
}

export function StoryAudioPlayer({ audioUrl, title }: StoryAudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null)
  const [mounted, setMounted] = useState(false)

  // Fix hydration issues
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="bg-black/60 text-white rounded-full p-4 backdrop-blur-sm">
        <Play size={24} className="text-white ml-1" />
      </div>
    )
  }

  const handlePlayPause = () => {
    console.log('Audio button clicked for:', title)
    console.log('Audio URL:', audioUrl)

    if (!audio) {
      const newAudio = new Audio(audioUrl)
      newAudio.onended = () => setIsPlaying(false)
      newAudio.onerror = (e) => {
        console.error('Audio failed to load:', e)
        alert('Audio file could not be loaded. Please try again later.')
      }
      setAudio(newAudio)
      newAudio.play()
      setIsPlaying(true)
    } else {
      if (isPlaying) {
        audio.pause()
        setIsPlaying(false)
      } else {
        audio.play()
        setIsPlaying(true)
      }
    }
  }

  return (
    <motion.button
      className="bg-black/60 hover:bg-black/80 text-white rounded-full p-4 backdrop-blur-sm transition-all"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={handlePlayPause}
      aria-label={isPlaying ? "Pause audio" : "Play audio"}
    >
      {isPlaying ? (
        <Pause size={24} className="text-white" />
      ) : (
        <Play size={24} className="text-white ml-1" />
      )}
    </motion.button>
  )
}