import { NextRequest, NextResponse } from 'next/server'
import { getRateLimitStats } from '@/lib/rate-limiter'
import { requireAdminAuth } from '@/lib/admin-auth'

// Get rate limiting statistics (admin only)
export async function GET(request: NextRequest) {
  try {
    // Require admin authentication
    const authResult = await requireAdminAuth('analytics.view')
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { admin } = authResult
    
    // Get rate limit statistics
    const stats = getRateLimitStats()
    
    // Format data for admin dashboard
    const formattedStats = {
      summary: {
        totalActiveEntries: stats.totalEntries,
        timestamp: new Date().toISOString(),
      },
      entries: stats.entries
        .filter(entry => entry.remaining > 0) // Only show active entries
        .sort((a, b) => b.count - a.count) // Sort by request count
        .slice(0, 100) // Limit to top 100
        .map(entry => ({
          ...entry,
          type: entry.key.split(':')[0],
          ip: entry.key.split(':')[1],
          endpoint: entry.key.split(':').slice(2).join(':'),
          resetTimeFormatted: new Date(entry.resetTime).toISOString(),
          remainingSeconds: Math.ceil(entry.remaining / 1000),
        })),
      rateLimitConfigs: {
        auth: { windowMinutes: 15, maxRequests: 5 },
        admin: { windowMinutes: 5, maxRequests: 30 },
        form: { windowMinutes: 10, maxRequests: 5 },
        quiz: { windowMinutes: 5, maxRequests: 10 },
        api: { windowMinutes: 1, maxRequests: 100 },
        public: { windowMinutes: 1, maxRequests: 200 },
      }
    }

    console.log(`✅ Rate limit stats accessed by admin: ${admin.email}`)
    
    return NextResponse.json({
      success: true,
      data: formattedStats
    })

  } catch (error) {
    console.error('Error fetching rate limit stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch rate limit statistics' },
      { status: 500 }
    )
  }
}

// Clear rate limit entries (admin only, super admin required)
export async function DELETE(request: NextRequest) {
  try {
    // Require super admin authentication
    const authResult = await requireAdminAuth('admin.manage')
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { admin } = authResult

    // Check if super admin
    if (admin.role !== 'super_admin') {
      return NextResponse.json(
        { error: 'Forbidden: Super admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')
    const ip = searchParams.get('ip')

    if (key) {
      // Clear specific rate limit entry
      const stats = getRateLimitStats()
      const rateLimitStore = (globalThis as any).__rateLimitStore as Map<string, any>
      
      if (rateLimitStore && rateLimitStore.has(key)) {
        rateLimitStore.delete(key)
        console.log(`🗑️ Rate limit entry cleared by ${admin.email}: ${key}`)
        
        return NextResponse.json({
          success: true,
          message: `Rate limit entry cleared: ${key}`
        })
      } else {
        return NextResponse.json(
          { error: 'Rate limit entry not found' },
          { status: 404 }
        )
      }
    } else if (ip) {
      // Clear all entries for specific IP
      const stats = getRateLimitStats()
      const rateLimitStore = (globalThis as any).__rateLimitStore as Map<string, any>
      
      if (rateLimitStore) {
        let clearedCount = 0
        for (const [entryKey] of rateLimitStore.entries()) {
          if (entryKey.includes(`:${ip}:`)) {
            rateLimitStore.delete(entryKey)
            clearedCount++
          }
        }
        
        console.log(`🗑️ ${clearedCount} rate limit entries cleared by ${admin.email} for IP: ${ip}`)
        
        return NextResponse.json({
          success: true,
          message: `${clearedCount} rate limit entries cleared for IP: ${ip}`
        })
      }
    } else {
      return NextResponse.json(
        { error: 'Missing required parameter: key or ip' },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error clearing rate limit entries:', error)
    return NextResponse.json(
      { error: 'Failed to clear rate limit entries' },
      { status: 500 }
    )
  }
}