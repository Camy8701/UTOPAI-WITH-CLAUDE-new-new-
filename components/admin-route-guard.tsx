"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminAuth } from '@/hooks/use-admin-auth'
import { Loader2, Shield, AlertTriangle } from 'lucide-react'

interface AdminRouteGuardProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export default function AdminRouteGuard({ children, fallback }: AdminRouteGuardProps) {
  const { user, loading, isAuthenticated } = useAdminAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      console.log('Redirecting to admin login - user not authenticated')
      router.push('/admin/login')
    }
  }, [loading, isAuthenticated, router])

  // Show loading spinner while checking authentication
  if (loading) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <Shield className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Verifying Admin Access
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Please wait while we authenticate your credentials...
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Show error if not authenticated (while redirect happens)
  if (!isAuthenticated) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <AlertTriangle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Authentication Required
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Redirecting to admin login...
            </p>
          </div>
        </div>
      </div>
    )
  }

  // User is authenticated, show the protected content
  return <>{children}</>
}