import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  // Return empty leaderboard for now to prevent 501 errors
  return NextResponse.json({
    leaderboard: [],
    total: 0,
    message: 'Quiz leaderboard feature coming soon'
  }, { status: 200 })
}

export async function POST(request: NextRequest) {
  // Return success response for quiz submissions
  return NextResponse.json({
    success: true,
    message: 'Quiz submission received'
  }, { status: 200 })
}
