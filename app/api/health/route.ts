import { NextRequest, NextResponse } from 'next/server'

// Simple health check endpoint - demonstrates rate limiting in action
export async function GET(request: NextRequest) {
  try {
    // This endpoint will be rate limited by the middleware
    // Public rate limit: 200 requests per minute
    
    const timestamp = new Date().toISOString()
    
    return NextResponse.json({
      status: 'healthy',
      timestamp,
      message: 'UTOP-AI Blog API is running',
      rateLimit: {
        note: 'This endpoint is rate limited to 200 requests per minute',
        headers: 'Check X-RateLimit-* headers for current limits'
      }
    })

  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        message: 'Health check failed'
      },
      { status: 500 }
    )
  }
}

// Test endpoint for demonstrating different rate limits
export async function POST(request: NextRequest) {
  try {
    // This will have general API rate limiting: 100 requests per minute
    const body = await request.json().catch(() => ({}))
    
    return NextResponse.json({
      status: 'success',
      timestamp: new Date().toISOString(),
      message: 'POST request received',
      receivedData: body,
      rateLimit: {
        note: 'POST requests are rate limited to 100 requests per minute',
        headers: 'Check X-RateLimit-* headers for current limits'
      }
    })

  } catch (error) {
    console.error('Health check POST error:', error)
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        message: 'POST request failed'
      },
      { status: 500 }
    )
  }
}