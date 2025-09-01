/**
 * Type definitions for the application
 */

export interface Product {
  id: string
  title: string
  description: string
  price: number | string
  originalPrice?: string
  category?: string
  rating?: number
  reviews?: number
  image?: string
  imageSrc?: string
  imageAlt?: string
  href?: string
  type?: string
  bestseller?: boolean
  color?: string
}

export interface User {
  id: string
  name: string
  email: string
  avatar?: string
  role?: "user" | "admin" | "moderator"
  createdAt: Date
  updatedAt: Date
}

export interface Article {
  id: string
  title: string
  content: string
  excerpt: string
  author: string
  publishedAt: Date
  updatedAt: Date
  tags: string[]
  image?: string
  slug: string
  status: "draft" | "published" | "archived"
}

export interface Quiz {
  id: string
  title: string
  description: string
  questions: QuizQuestion[]
  category: string
  difficulty: "easy" | "medium" | "hard"
  timeLimit?: number
  image?: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctAnswer: number
  explanation?: string
}

export interface PaymentAnalytics {
  id: string
  productId: string
  productName: string
  amount: number
  currency: string
  status: "initiated" | "processing" | "succeeded" | "failed" | "cancelled"
  errorType?: string
  errorMessage?: string
  sessionId?: string
  timestamp: Date
  processingTime?: number
}

export interface AdminUser {
  id: string
  email: string
  role: "super_admin" | "admin" | "editor" | "moderator"
  permissions: string[]
  lastLogin?: Date
  isActive: boolean
}

export interface AuditLog {
  id: string
  userId: string
  action: string
  resource: string
  details: Record<string, any>
  timestamp: Date
  ipAddress?: string
  userAgent?: string
}

export interface Activity {
  id: string
  type: "story_liked" | "story_unliked" | "story_saved" | "story_unsaved" | "story_shared" | "story_read" | "profile_updated" | "login" | "signup"
  title: string
  description: string
  timestamp: string
  metadata?: {
    storyImage?: string
    storyTitle?: string
    platform?: string
  }
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ErrorInfo {
  message: string
  stack?: string
  componentStack?: string
  errorBoundary?: string
}

export interface MainNavItem {
  title: string
  href?: string
  disabled?: boolean
  external?: boolean
  icon?: string
  description?: string
}

// Blog post related types
export interface BlogPost {
  id: string
  title: string
  content: string
  excerpt?: string | null
  slug: string
  author_id: string
  category: string
  content_type: string
  section: string
  published: boolean
  featured: boolean
  like_count: number
  comment_count: number
  view_count: number
  thumbnail_url?: string | null
  audio_url?: string | null
  video_url?: string | null
  read_time?: string | null
  created_at: string
  updated_at: string
  published_at?: string | null
}

// Story content interface for homepage
export interface StoryContent {
  id: string
  title: string
  content: string
  image: string
  hasStory: boolean
  date: string
  description: string
  slug: string
  excerpt?: string | null
  category: string
  content_type: string
  section: string
  published: boolean
  featured: boolean
  like_count: number
  comment_count: number
  view_count: number
  thumbnail_url?: string | null
  audio_url?: string | null
  video_url?: string | null
  read_time?: string | null
  created_at: string
  updated_at: string
  published_at?: string | null
}

// User profile types
export interface UserProfile {
  id: string
  email: string
  full_name?: string | null
  avatar_url?: string | null
  google_id?: string | null
  quiz_points?: number
  total_quiz_attempts?: number
  created_at: string
  updated_at: string
}

// Extended Firebase User type
export interface FirebaseUser {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
  user_metadata?: {
    full_name?: string
    avatar_url?: string
  }
}

// Audit context type
export interface AuditContextType {
  logAction: (action: string, resource: string, details?: Record<string, any>) => Promise<void>
  clearLogs: () => Promise<void>
  exportLogs: (format: 'json' | 'csv') => Promise<void>
}
