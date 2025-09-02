import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { checkRateLimit, createRateLimitErrorResponse, createRateLimitHeaders } from '@/lib/rate-limiter'

// Protected admin routes that require authentication
const PROTECTED_ADMIN_ROUTES = [
  '/admin',
  '/admin/posts',
  '/admin/comments',
  '/admin/users',
  '/admin/analytics',
  '/admin/settings',
  '/admin/media',
  '/admin/audit'
]

// Admin API routes that require authentication
const PROTECTED_ADMIN_API_ROUTES = [
  '/api/admin/'
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Apply rate limiting to API routes first
  if (pathname.startsWith('/api/')) {
    const rateLimitResult = await handleAPIRateLimit(request)
    if (rateLimitResult) return rateLimitResult
  }

  // Check if this is a protected admin route
  if (PROTECTED_ADMIN_ROUTES.some(route => pathname.startsWith(route)) && pathname !== '/admin/login') {
    const adminResult = await handleAdminRouteProtection(request)
    if (adminResult) return adminResult
  }

  // Check if this is a protected admin API route
  if (PROTECTED_ADMIN_API_ROUTES.some(route => pathname.startsWith(route)) && 
      pathname !== '/api/admin/auth' && 
      pathname !== '/api/admin/simple-auth' &&
      pathname !== '/api/admin/verify' &&
      pathname !== '/api/admin/setup' &&
      pathname !== '/api/admin/debug' &&
      pathname !== '/api/admin/test-upload' &&
      pathname !== '/api/admin/diagnostics') {
    const apiResult = await handleAdminAPIProtection(request)
    if (apiResult) return apiResult
  }

  // Handle CORS for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const response = NextResponse.next()

    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', request.headers.get('origin') || '*')
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cookie')

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return response
    }

    return response
  }

  return NextResponse.next()
}

/**
 * Handle API rate limiting
 */
async function handleAPIRateLimit(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip rate limiting for OPTIONS requests (CORS preflight)
  if (request.method === 'OPTIONS') {
    return null
  }

  // Determine rate limit type based on endpoint
  let rateLimitType: keyof typeof import('@/lib/rate-limiter').RATE_LIMIT_CONFIGS = 'api'
  
  if (pathname.includes('/auth')) {
    rateLimitType = 'auth'
  } else if (pathname.startsWith('/api/admin/')) {
    rateLimitType = 'admin'
  } else if (pathname.includes('/contact') || pathname.includes('/submit')) {
    rateLimitType = 'form'
  } else if (pathname.includes('/quiz/')) {
    rateLimitType = 'quiz'
  } else if (request.method === 'GET' && !pathname.includes('/admin')) {
    rateLimitType = 'public'
  }

  // Check rate limit
  const rateLimitResult = checkRateLimit(request, pathname, rateLimitType)
  
  if (!rateLimitResult.success) {
    console.warn(`🚫 Rate limit exceeded: ${rateLimitType} - ${pathname}`)
    return createRateLimitErrorResponse(rateLimitResult)
  }

  // Rate limit passed, continue processing
  return null
}

/**
 * Protect admin dashboard routes
 */
async function handleAdminRouteProtection(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get('admin-session')?.value

    if (!sessionCookie) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }

    // SECURITY ENHANCEMENT: Check session expiration (backward compatible)
    try {
      const sessionData = JSON.parse(sessionCookie)
      
      // Check if session has expired
      if (sessionData.expiresAt && Date.now() > sessionData.expiresAt) {
        console.log('🕒 Admin session expired, redirecting to login')
        const response = NextResponse.redirect(new URL('/admin/login', request.url))
        response.cookies.set('admin-session', '', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 0,
          path: '/admin',
        })
        return response
      }
      
      // Session is valid and not expired
      return null
      
    } catch (parseError) {
      // If parsing fails, treat as old format (backward compatibility)
      console.log('📝 Using legacy session format (backward compatible)')
      return null
    }

  } catch (error) {
    console.warn('Invalid admin session:', error)
    // Clear invalid session cookie and redirect to login
    const response = NextResponse.redirect(new URL('/admin/login', request.url))
    response.cookies.set('admin-session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/admin',
    })
    return response
  }
}

/**
 * Protect admin API routes
 */
async function handleAdminAPIProtection(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get('admin-session')?.value

    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin authentication required' },
        { status: 401 }
      )
    }

    // SECURITY ENHANCEMENT: Check API session expiration (backward compatible)
    try {
      const sessionData = JSON.parse(sessionCookie)
      
      // Check if session has expired
      if (sessionData.expiresAt && Date.now() > sessionData.expiresAt) {
        console.log('🕒 Admin API session expired')
        return NextResponse.json(
          { error: 'Unauthorized: Session expired' },
          { status: 401 }
        )
      }
      
      // Session is valid and not expired
      return null
      
    } catch (parseError) {
      // If parsing fails, treat as old format (backward compatibility)
      console.log('📝 Using legacy API session format (backward compatible)')
      return null
    }

  } catch (error) {
    console.warn('Invalid admin API session:', error)
    return NextResponse.json(
      { error: 'Unauthorized: Invalid session' },
      { status: 401 }
    )
  }
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/:path*'
  ]
}