"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Volume2 } from "lucide-react"

interface StoryContent {
  title: string
  content: string
  audioUrl?: string
}

type StoryModalProps = {
  isOpen: boolean
  onClose: () => void
  title?: string
  content?: string
  story?: StoryContent | null
  audioUrl?: string
  onListen?: (content: string) => void
}

export default function StoryModal({ isOpen, onClose, title, content, story, audioUrl, onListen }: StoryModalProps) {
  const [mounted, setMounted] = useState(false)

  // Use story prop if available, otherwise fall back to individual props
  const displayTitle = story?.title || title || "Story"
  const displayContent = story?.content || content || ""
  const displayAudioUrl = story?.audioUrl || audioUrl

  useEffect(() => {
    setMounted(true)
    if (isOpen) {
      document.body.style.overflow = "hidden"
    }
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [isOpen])

  const handleListen = () => {
    // If we have an audio file, play it directly
    if (displayAudioUrl) {
      const audio = new Audio(displayAudioUrl)
      audio.play().catch(error => {
        console.error('Error playing audio:', error)
        alert('Audio file failed to load')
      })
    } else {
      alert('No audio file available for this story')
    }
  }


  if (!mounted) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-4xl max-h-[85vh] overflow-y-auto"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-gray-900 p-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center z-10">
              <h2 className="text-xl font-bold dark:text-white pr-4">{displayTitle}</h2>
              <div className="flex items-center gap-2 flex-shrink-0">
                {displayContent && (
                  <button
                    onClick={handleListen}
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-2 text-blue-500"
                  >
                    <Volume2 className="h-5 w-5" />
                    <span className="text-sm font-medium">Listen</span>
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <X className="h-6 w-6 dark:text-white" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {displayContent ? (
                <div className="prose dark:prose-invert max-w-none">
                  {displayContent.split("\n\n").map((paragraph, i) => (
                    <p key={i} className="mb-4 text-gray-800 dark:text-gray-200 leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400 text-lg">Story content is loading...</p>
                </div>
              )}
            </div>
          </motion.div>

        </motion.div>
      )}
    </AnimatePresence>
  )
}
