"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import Image from "next/image"
import VideoPlayer from "./video-player"

interface CarouselImage {
  src: string
  alt: string
  story?: {
    id: string
    title: string
    slug?: string
    description: string
    audio_url?: string
    video_url?: string
  }
}

interface AutoScrollCarouselProps {
  images: CarouselImage[]
  speed?: number
  className?: string
  onReadClick?: (story: CarouselImage['story']) => void
  onListenClick?: (story: CarouselImage['story']) => void
}

export default function AutoScrollCarousel({ 
  images, 
  speed = 20, 
  className = "", 
  onReadClick, 
  onListenClick 
}: AutoScrollCarouselProps) {
  const [duplicatedImages, setDuplicatedImages] = useState<CarouselImage[]>([])
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    // Ensure we have at least 3 unique items for proper carousel display
    let carouselItems = [...images];
    
    // If we have fewer than 3 items, pad with additional unique items or fallbacks
    while (carouselItems.length < 3) {
      if (images.length > 0) {
        // If we have items but not enough, cycle through them with unique keys
        const originalLength = images.length;
        const nextIndex = carouselItems.length % originalLength;
        carouselItems.push({
          ...images[nextIndex],
          // Make each item unique by adding a suffix to avoid key conflicts
          alt: `${images[nextIndex].alt} (${Math.floor(carouselItems.length / originalLength) + 1})`
        });
      } else {
        // If no items at all, add fallback items
        carouselItems.push({
          src: "/images/carousel-1.webp",
          alt: `Fallback Carousel Item ${carouselItems.length + 1}`,
          story: {
            id: `fallback-${carouselItems.length}`,
            title: "Featured AI Fiction",
            description: "Discover amazing AI-generated stories and narratives.",
          }
        });
      }
    }
    
    // Now duplicate for seamless scrolling
    setDuplicatedImages([...carouselItems, ...carouselItems, ...carouselItems])
  }, [images])

  useEffect(() => {
    if (containerRef.current) {
      setWidth(containerRef.current.scrollWidth - containerRef.current.offsetWidth)
    }
  }, [duplicatedImages])

  return (
    <div className={`overflow-hidden ${className}`} ref={containerRef}>
      <motion.div
        className="flex gap-6"
        animate={{
          x: [-width / 3, (-width * 2) / 3],
        }}
        transition={{
          x: {
            duration: speed,
            repeat: Number.POSITIVE_INFINITY,
            repeatType: "loop",
            ease: "linear",
          },
        }}
      >
        {duplicatedImages.map((image, index) => (
          <motion.div
            key={index}
            className="min-w-[560px] h-[400px] relative rounded-lg overflow-hidden flex-shrink-0 bg-gradient-to-r from-blue-600 to-red-600 p-[2px] group"
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3 }}
          >
            <div className="absolute inset-0 bg-black rounded-lg overflow-hidden m-[1px]">
              {image.story?.video_url ? (
                <VideoPlayer
                  videoUrl={image.story.video_url}
                  thumbnailUrl={image.src}
                  title={image.alt}
                  className="w-full h-full"
                  showPlayButton={true}
                  aspectRatio="landscape"
                />
              ) : (
                <Image
                  src={image.src || "/placeholder.svg"}
                  alt={image.alt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 560px"
                />
              )}
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              
              {/* Story content overlay */}
              {image.story && (
                <div className="absolute inset-0 flex flex-col justify-end p-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <h3 className="text-xl font-bold mb-2 drop-shadow-2xl">{image.story.title}</h3>
                  <p className="text-sm text-gray-200 mb-4 line-clamp-2 drop-shadow-lg">{image.story.description}</p>
                  
                  {/* Action buttons */}
                  <div className="flex gap-3">
                    <motion.button
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium shadow-lg"
                      whileHover={{ scale: 1.05, y: -2, boxShadow: "0 10px 25px rgba(59, 130, 246, 0.4)" }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onReadClick?.(image.story)
                      }}
                    >
                      Read
                    </motion.button>
                    <motion.button
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium shadow-lg"
                      whileHover={{ scale: 1.05, y: -2, boxShadow: "0 10px 25px rgba(239, 68, 68, 0.4)" }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onListenClick?.(image.story)
                      }}
                    >
                      Listen
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  )
}