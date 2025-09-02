import { NextRequest, NextResponse } from 'next/server'
import { securityLogger } from '@/lib/security-logger'

export async function GET(request: NextRequest) {
  try {
    // Check admin session (reuse existing middleware logic)
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Admin authentication required' },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const type = url.searchParams.get('type')
    const count = parseInt(url.searchParams.get('count') || '50')

    let events
    if (type) {
      events = securityLogger.getEventsByType(type as any, count)
    } else {
      events = securityLogger.getRecentEvents(count)
    }

    const summary = securityLogger.getSecuritySummary()

    return NextResponse.json({
      success: true,
      events,
      summary,
      generated_at: new Date().toISOString()
    })

  } catch (error) {
    console.error('Security events API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch security events' },
      { status: 500 }
    )
  }
}