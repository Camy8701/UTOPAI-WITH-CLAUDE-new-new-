// Security event logging utility
// This helps track security events without breaking functionality

export interface SecurityEvent {
  type: 'auth_attempt' | 'auth_failure' | 'session_expired' | 'unauthorized_access' | 'suspicious_activity'
  userId?: string
  email?: string
  ip?: string
  userAgent?: string
  path?: string
  details?: string
  timestamp: string
}

class SecurityLogger {
  private events: SecurityEvent[] = []
  private maxEvents = 1000 // Keep last 1000 events in memory

  logEvent(event: Omit<SecurityEvent, 'timestamp'>) {
    const securityEvent: SecurityEvent = {
      ...event,
      timestamp: new Date().toISOString()
    }

    // Add to in-memory store
    this.events.push(securityEvent)
    
    // Maintain max size
    if (this.events.length > this.maxEvents) {
      this.events.shift()
    }

    // Console log for immediate visibility (in development)
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚨 SECURITY EVENT: ${event.type}`, securityEvent)
    }

    // In production, you'd send this to your logging service
    // Example: Sentry, LogRocket, DataDog, etc.
  }

  getRecentEvents(count = 50): SecurityEvent[] {
    return this.events.slice(-count)
  }

  getEventsByType(type: SecurityEvent['type'], count = 10): SecurityEvent[] {
    return this.events
      .filter(event => event.type === type)
      .slice(-count)
  }

  // Helper methods for common security events
  logAuthAttempt(email: string, ip: string, userAgent: string, success: boolean) {
    this.logEvent({
      type: success ? 'auth_attempt' : 'auth_failure',
      email,
      ip,
      userAgent,
      details: success ? 'Login successful' : 'Login failed'
    })
  }

  logSessionExpired(userId: string, email: string) {
    this.logEvent({
      type: 'session_expired',
      userId,
      email,
      details: 'Session expired and cleared'
    })
  }

  logUnauthorizedAccess(path: string, ip: string, details?: string) {
    this.logEvent({
      type: 'unauthorized_access',
      path,
      ip,
      details: details || 'Attempted to access protected resource'
    })
  }

  logSuspiciousActivity(details: string, ip?: string, path?: string) {
    this.logEvent({
      type: 'suspicious_activity',
      ip,
      path,
      details
    })
  }

  // Get security summary
  getSecuritySummary() {
    const now = Date.now()
    const last24h = now - (24 * 60 * 60 * 1000)
    const recentEvents = this.events.filter(e => new Date(e.timestamp).getTime() > last24h)

    return {
      totalEvents: this.events.length,
      last24Hours: {
        total: recentEvents.length,
        authAttempts: recentEvents.filter(e => e.type === 'auth_attempt').length,
        authFailures: recentEvents.filter(e => e.type === 'auth_failure').length,
        unauthorizedAccess: recentEvents.filter(e => e.type === 'unauthorized_access').length,
        suspiciousActivity: recentEvents.filter(e => e.type === 'suspicious_activity').length
      }
    }
  }
}

// Export singleton instance
export const securityLogger = new SecurityLogger()

// Helper function to extract IP from request
export function getClientIP(request: Request): string {
  // Check various headers for client IP
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const clientIp = request.headers.get('x-client-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIp) return realIp
  if (clientIp) return clientIp
  
  return 'unknown'
}