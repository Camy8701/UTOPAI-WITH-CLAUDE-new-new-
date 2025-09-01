import { NextRequest, NextResponse } from 'next/server'

interface RateLimitConfig {
  windowMs: number      // Time window in milliseconds
  maxRequests: number   // Maximum requests per window
  message?: string      // Custom error message
  skipSuccessfulRequests?: boolean  // Don't count successful requests
  skipFailedRequests?: boolean      // Don't count failed requests
}

interface RateLimitEntry {
  count: number
  resetTime: number
}

// In-memory storage for rate limiting (use Redis in production)
const rateLimitStore = new Map<string, RateLimitEntry>()

// Rate limiting configurations for different endpoint types
export const RATE_LIMIT_CONFIGS = {
  // Authentication endpoints - very strict
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,            // 5 attempts per 15 minutes
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
  
  // Admin endpoints - strict
  admin: {
    windowMs: 5 * 60 * 1000,   // 5 minutes
    maxRequests: 30,           // 30 requests per 5 minutes
    message: 'Too many admin requests. Please wait before trying again.',
  },
  
  // Form submissions - moderate
  form: {
    windowMs: 10 * 60 * 1000,  // 10 minutes
    maxRequests: 5,            // 5 submissions per 10 minutes
    message: 'Too many form submissions. Please wait before submitting again.',
  },
  
  // Quiz submissions - moderate
  quiz: {
    windowMs: 5 * 60 * 1000,   // 5 minutes
    maxRequests: 50,           // 50 quiz requests per 5 minutes (includes leaderboard views)
    message: 'Too many quiz requests. Please wait before trying again.',
  },
  
  // General API - lenient
  api: {
    windowMs: 1 * 60 * 1000,   // 1 minute
    maxRequests: 100,          // 100 requests per minute
    message: 'Too many requests. Please slow down.',
  },
  
  // Public read operations - very lenient
  public: {
    windowMs: 1 * 60 * 1000,   // 1 minute
    maxRequests: 200,          // 200 requests per minute
    message: 'Too many requests. Please slow down.',
  }
} as const

/**
 * Generate rate limit key from request
 */
function generateRateLimitKey(
  request: NextRequest, 
  endpoint: string, 
  type: keyof typeof RATE_LIMIT_CONFIGS
): string {
  // Get client IP address
  const ip = getClientIP(request)
  
  // For auth endpoints, also include email if available
  if (type === 'auth') {
    const body = request.headers.get('content-type')?.includes('application/json')
    // Note: We can't easily get the email from body here without consuming the stream
    // So we'll use IP + endpoint for now
    return `${type}:${ip}:${endpoint}`
  }
  
  return `${type}:${ip}:${endpoint}`
}

/**
 * Get client IP address from request
 */
function getClientIP(request: NextRequest): string {
  // Check various headers for real IP
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  const cfConnectingIP = request.headers.get('cf-connecting-ip')
  
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  if (cfConnectingIP) {
    return cfConnectingIP
  }
  
  // Fallback to connection IP (might be proxy IP)
  // Note: request.ip is not available in NextRequest, using fallback
  return 'unknown'
}

/**
 * Check if request should be rate limited
 */
export function checkRateLimit(
  request: NextRequest,
  endpoint: string,
  type: keyof typeof RATE_LIMIT_CONFIGS
): {
  success: boolean
  limit: number
  current: number
  remaining: number
  resetTime: number
  error?: string
} {
  const config = RATE_LIMIT_CONFIGS[type]
  const key = generateRateLimitKey(request, endpoint, type)
  const now = Date.now()
  
  // Clean up expired entries periodically
  cleanupExpiredEntries(now)
  
  // Get or create rate limit entry
  let entry = rateLimitStore.get(key)
  
  if (!entry || now > entry.resetTime) {
    // Create new entry or reset expired entry
    entry = {
      count: 1,
      resetTime: now + config.windowMs
    }
    rateLimitStore.set(key, entry)
    
    return {
      success: true,
      limit: config.maxRequests,
      current: 1,
      remaining: config.maxRequests - 1,
      resetTime: entry.resetTime
    }
  }
  
  // Check if limit exceeded
  if (entry.count >= config.maxRequests) {
    return {
      success: false,
      limit: config.maxRequests,
      current: entry.count,
      remaining: 0,
      resetTime: entry.resetTime,
      error: config.message || 'Rate limit exceeded'
    }
  }
  
  // Increment counter
  entry.count++
  rateLimitStore.set(key, entry)
  
  return {
    success: true,
    limit: config.maxRequests,
    current: entry.count,
    remaining: config.maxRequests - entry.count,
    resetTime: entry.resetTime
  }
}

/**
 * Create rate limit response headers
 */
export function createRateLimitHeaders(result: ReturnType<typeof checkRateLimit>): Record<string, string> {
  const resetTimeSeconds = Math.ceil((result.resetTime - Date.now()) / 1000)
  
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': Math.max(0, result.remaining).toString(),
    'X-RateLimit-Reset': Math.max(0, resetTimeSeconds).toString(),
    'X-RateLimit-Used': result.current.toString(),
  }
}

/**
 * Create rate limit error response
 */
export function createRateLimitErrorResponse(result: ReturnType<typeof checkRateLimit>): NextResponse {
  const headers = createRateLimitHeaders(result)
  const resetTimeSeconds = Math.ceil((result.resetTime - Date.now()) / 1000)
  
  const response = NextResponse.json(
    {
      error: result.error || 'Rate limit exceeded',
      retryAfter: resetTimeSeconds,
      limit: result.limit,
      current: result.current,
    },
    { status: 429 }
  )
  
  // Add rate limit headers
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value)
  })
  
  // Add Retry-After header
  response.headers.set('Retry-After', resetTimeSeconds.toString())
  
  return response
}

/**
 * Rate limiting middleware function
 */
export function withRateLimit(
  type: keyof typeof RATE_LIMIT_CONFIGS,
  endpoint?: string
) {
  return (handler: (request: NextRequest) => Promise<NextResponse> | NextResponse) => {
    return async (request: NextRequest): Promise<NextResponse> => {
      const endpointName = endpoint || request.nextUrl.pathname
      
      // Check rate limit
      const rateLimitResult = checkRateLimit(request, endpointName, type)
      
      if (!rateLimitResult.success) {
        console.warn(`🚫 Rate limit exceeded for ${getClientIP(request)} on ${endpointName}`)
        return createRateLimitErrorResponse(rateLimitResult)
      }
      
      // Execute the handler
      const response = await handler(request)
      
      // Add rate limit headers to successful responses
      const headers = createRateLimitHeaders(rateLimitResult)
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value)
      })
      
      return response
    }
  }
}

/**
 * Clean up expired entries to prevent memory leaks
 */
function cleanupExpiredEntries(now: number) {
  // Only cleanup every 5 minutes to avoid performance impact
  const lastCleanup = (globalThis as any).__lastRateLimitCleanup || 0
  if (now - lastCleanup < 5 * 60 * 1000) {
    return
  }
  
  let deletedCount = 0
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key)
      deletedCount++
    }
  }
  
  if (deletedCount > 0) {
    console.log(`🧹 Cleaned up ${deletedCount} expired rate limit entries`)
  }
  
  (globalThis as any).__lastRateLimitCleanup = now
}

/**
 * Get current rate limit stats (for monitoring)
 */
export function getRateLimitStats() {
  return {
    totalEntries: rateLimitStore.size,
    entries: Array.from(rateLimitStore.entries()).map(([key, entry]) => ({
      key,
      count: entry.count,
      resetTime: entry.resetTime,
      remaining: Math.max(0, entry.resetTime - Date.now())
    }))
  }
}