"use client"

import { useFirebaseAuth } from '@/components/firebase-auth-provider'
import { useActivity } from '@/components/activity-context'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Activity,
  Heart,
  Bookmark,
  Share2,
  Eye,
  MessageCircle,
  Calendar,
  User,
  TrendingUp,
  Clock,
  Filter,
  ChevronDown
} from 'lucide-react'

interface UserActivity {
  id: string
  type: 'story_liked' | 'story_saved' | 'story_shared' | 'story_read' | 'comment_posted' | 'quiz_completed' | 'profile_updated' | 'login'
  description: string
  timestamp: string
  post_title?: string
  post_slug?: string
  quiz_score?: number
  details?: any
}

export default function ActivitiesPage() {
  const { user, loading } = useFirebaseAuth()
  const { getRecentActivities } = useActivity()
  const [activities, setActivities] = useState<UserActivity[]>([])
  const [filteredActivities, setFilteredActivities] = useState<UserActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFilter, setSelectedFilter] = useState<string>('all')
  const [showFilterDropdown, setShowFilterDropdown] = useState(false)

  const activityFilters = [
    { value: 'all', label: 'All Activities', icon: Activity },
    { value: 'story_liked', label: 'Liked Stories', icon: Heart },
    { value: 'story_saved', label: 'Saved Stories', icon: Bookmark },
    { value: 'story_shared', label: 'Shared Stories', icon: Share2 },
    { value: 'story_read', label: 'Read Stories', icon: Eye },
    { value: 'comment_posted', label: 'Comments', icon: MessageCircle },
    { value: 'quiz_completed', label: 'Quiz Completed', icon: TrendingUp },
    { value: 'profile_updated', label: 'Profile Updates', icon: User },
  ]

  useEffect(() => {
    if (user) {
      loadUserActivities()
    } else if (!loading) {
      setIsLoading(false)
    }
  }, [user, loading])

  useEffect(() => {
    filterActivities()
  }, [activities, selectedFilter])

  const loadUserActivities = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Get activities from the activity context
      const recentActivities = getRecentActivities(50) // Get more activities
      
      // For now, we'll use the context activities and supplement with API if needed
      const headers: any = {
        'Content-Type': 'application/json',
      }
      
      if (user) {
        headers['x-user-id'] = user.uid
        headers['x-user-email'] = user.email
        try {
          const token = await user.getIdToken()
          headers['authorization'] = `Bearer ${token}`
        } catch (tokenError) {
          console.warn('Could not get auth token:', tokenError)
        }
      }

      try {
        const response = await fetch('/api/user/activities', {
          credentials: 'include',
          headers,
        })

        if (response.ok) {
          const data = await response.json()
          setActivities(data.activities || recentActivities)
        } else {
          // Fallback to context activities
          setActivities(recentActivities)
        }
      } catch (apiError) {
        // Fallback to context activities
        console.warn('API call failed, using context activities:', apiError)
        setActivities(recentActivities)
      }

    } catch (error) {
      console.error('Error loading activities:', error)
      setError('Failed to load activities')
    } finally {
      setIsLoading(false)
    }
  }

  const filterActivities = () => {
    if (selectedFilter === 'all') {
      setFilteredActivities(activities)
    } else {
      setFilteredActivities(activities.filter(activity => activity.type === selectedFilter))
    }
  }

  const getActivityIcon = (type: string) => {
    const iconMap: { [key: string]: React.ComponentType<any> } = {
      story_liked: Heart,
      story_saved: Bookmark,
      story_shared: Share2,
      story_read: Eye,
      comment_posted: MessageCircle,
      quiz_completed: TrendingUp,
      profile_updated: User,
      login: User
    }
    return iconMap[type] || Activity
  }

  const getActivityColor = (type: string) => {
    const colorMap: { [key: string]: string } = {
      story_liked: 'text-red-500 bg-red-100 dark:bg-red-900/20',
      story_saved: 'text-green-500 bg-green-100 dark:bg-green-900/20',
      story_shared: 'text-blue-500 bg-blue-100 dark:bg-blue-900/20',
      story_read: 'text-purple-500 bg-purple-100 dark:bg-purple-900/20',
      comment_posted: 'text-orange-500 bg-orange-100 dark:bg-orange-900/20',
      quiz_completed: 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/20',
      profile_updated: 'text-indigo-500 bg-indigo-100 dark:bg-indigo-900/20',
      login: 'text-gray-500 bg-gray-100 dark:bg-gray-700'
    }
    return colorMap[type] || 'text-gray-500 bg-gray-100 dark:bg-gray-700'
  }

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date()
    const activityTime = new Date(timestamp)
    const diffInSeconds = Math.floor((now.getTime() - activityTime.getTime()) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return activityTime.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Activity className="h-16 w-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Sign In Required
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Please sign in to view your activities
          </p>
          <Link 
            href="/"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
          >
            Go to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/dashboard"
            className="inline-flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors group mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Dashboard
          </Link>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                <Activity className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Recent Activities</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Your activity history and interactions
                </p>
              </div>
            </div>

            {/* Filter Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <Filter className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {activityFilters.find(f => f.value === selectedFilter)?.label}
                </span>
                <ChevronDown className="h-4 w-4" />
              </button>

              {showFilterDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10">
                  {activityFilters.map((filter) => {
                    const IconComponent = filter.icon
                    return (
                      <button
                        key={filter.value}
                        onClick={() => {
                          setSelectedFilter(filter.value)
                          setShowFilterDropdown(false)
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 first:rounded-t-lg last:rounded-b-lg"
                      >
                        <IconComponent className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">{filter.label}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Activities Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 dark:text-red-400 text-lg mb-4">{error}</p>
            <button
              onClick={loadUserActivities}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Try Again
            </button>
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-16 w-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {selectedFilter === 'all' ? 'No Activities Yet' : 'No Activities Found'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {selectedFilter === 'all' 
                ? 'Start exploring the blog to see your activities here'
                : 'Try a different filter to see more activities'
              }
            </p>
            <Link 
              href="/"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Explore Blog
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredActivities.map((activity) => {
              const IconComponent = getActivityIcon(activity.type)
              const colorClasses = getActivityColor(activity.type)
              
              return (
                <div key={activity.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className={`p-2 rounded-full ${colorClasses}`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-white font-medium mb-1">
                        {activity.description}
                      </p>
                      
                      {activity.post_title && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {activity.post_slug ? (
                            <Link 
                              href={`/posts/${activity.post_slug}`}
                              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                              "{activity.post_title}"
                            </Link>
                          ) : (
                            `"${activity.post_title}"`
                          )}
                        </p>
                      )}

                      {activity.quiz_score && (
                        <p className="text-sm text-green-600 dark:text-green-400 mb-2">
                          Score: {activity.quiz_score}%
                        </p>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(activity.timestamp)}</span>
                        <Calendar className="h-3 w-3 ml-2" />
                        <span>{new Date(activity.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}

            {/* Show more activities hint */}
            {activities.length > filteredActivities.length && selectedFilter !== 'all' && (
              <div className="text-center py-6">
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                  Showing {filteredActivities.length} of {activities.length} activities
                </p>
                <button
                  onClick={() => setSelectedFilter('all')}
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium"
                >
                  Show All Activities
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}