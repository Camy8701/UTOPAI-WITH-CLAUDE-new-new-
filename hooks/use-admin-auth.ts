"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { onAuthStateChanged, User } from 'firebase/auth'
import { auth } from '@/lib/firebase'

interface AdminUser {
  uid: string
  email: string
  displayName?: string
  role: string
  isAdmin: boolean
}

interface UseAdminAuthReturn {
  user: AdminUser | null
  loading: boolean
  isAuthenticated: boolean
  signOut: () => Promise<void>
}

export function useAdminAuth(): UseAdminAuthReturn {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        setUser(null)
        setLoading(false)
        return
      }

      try {
        // Get ID token and verify admin status with server
        const idToken = await firebaseUser.getIdToken()
        
        const response = await fetch('/api/admin/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
        })

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.admin) {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || undefined,
              role: data.admin.role || 'admin',
              isAdmin: true
            })
          } else {
            console.warn('User authenticated but not authorized as admin')
            setUser(null)
          }
        } else {
          console.warn('Admin verification failed')
          setUser(null)
        }
      } catch (error) {
        console.error('Admin auth verification error:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    })

    return () => unsubscribe()
  }, [])

  const signOut = async () => {
    try {
      const { signOut: firebaseSignOut } = await import('firebase/auth')
      await firebaseSignOut(auth)
      setUser(null)
      router.push('/admin/login')
    } catch (error) {
      console.error('Admin sign out error:', error)
    }
  }

  return {
    user,
    loading,
    isAuthenticated: !!user,
    signOut
  }
}