"use client"

import { useEffect, useRef, useState } from "react"
import AnimateInView from "./animate-in-view"
import "../app/fonts.css" // Make sure this file exists with the Geliat font import

export default function HeroSection() {
  const textRef = useRef<HTMLHeadingElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [fontSize, setFontSize] = useState(80)
  const [headline, setHeadline] = useState<string | null>(null) // Start with null to indicate loading
  const [isLoading, setIsLoading] = useState(true)

  // First useEffect: Fetch website settings
  useEffect(() => {
    const fetchHeadline = async () => {
      try {
        const response = await fetch('/api/admin/website-settings')
        const data = await response.json()
        if (data.success && data.settings.headline) {
          setHeadline(data.settings.headline)
        } else {
          setHeadline("LATEST AI CHRONICLES") // Fallback
        }
      } catch (error) {
        console.error('Error fetching headline:', error)
        setHeadline("LATEST AI CHRONICLES") // Fallback on error
      } finally {
        setIsLoading(false)
      }
    }
    
    fetchHeadline()
  }, [])

  // Second useEffect: Handle text resizing (must be called on every render)
  useEffect(() => {
    const resizeText = () => {
      if (!textRef.current || !containerRef.current) return

      const container = containerRef.current
      const text = textRef.current

      // Get container width with padding
      const containerWidth = container.offsetWidth - 32 // Account for px-4 (16px each side)

      // Start with a large font size and scale down
      let currentFontSize = Math.min(containerWidth * 0.12, 200) // Base calculation
      text.style.fontSize = `${currentFontSize}px`

      // Reduce font size until text fits in one line
      while (text.scrollWidth > containerWidth && currentFontSize > 16) {
        currentFontSize -= 1
        text.style.fontSize = `${currentFontSize}px`
      }

      setFontSize(currentFontSize)
    }

    // Initial resize
    resizeText()

    // Resize on window resize
    if (typeof window !== 'undefined') {
      window.addEventListener("resize", resizeText)
    }

    // Cleanup
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener("resize", resizeText)
      }
    }
  }, [headline]) // Re-run when headline changes

  // Don't render content until we have the headline
  if (isLoading || !headline) {
    return (
      <section className="relative py-16 lg:py-24 flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="container mx-auto px-4 text-center">
          <div style={{ minHeight: "1em", opacity: 0 }}>
            {/* Invisible placeholder to prevent layout shift */}
            <h1 className="font-semibold text-black dark:text-white tracking-tighter leading-none uppercase font-geliat whitespace-nowrap">
              LOADING...
            </h1>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="relative py-16 lg:py-24 flex items-center justify-center bg-white dark:bg-gray-900">
      <div ref={containerRef} className="container mx-auto px-4 text-center">
        <AnimateInView>
          <h1
            ref={textRef}
            className="font-semibold text-black dark:text-white tracking-tighter leading-none uppercase font-geliat whitespace-nowrap"
            style={{
              fontSize: `${fontSize}px`,
              minHeight: "1em", // Prevent layout shift
            }}
          >
            {headline}
          </h1>
        </AnimateInView>
      </div>
    </section>
  )
}
