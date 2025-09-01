"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useFirebaseAuth } from '@/components/firebase-auth-provider'
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

type UserProfile = {
  id: string
  name: string
  email: string
  avatar?: string
  joinDate: string
  quizPoints: number
  weeklyQuizPoints: number
  totalQuizzesCompleted: number
  bestWeeklyScore: number
}

type FavoriteItem = {
  id: string
  title: string
  image: string
  type: "story" | "article" | "collection"
  dateAdded: string
}

type LikedItem = {
  id: string
  count: number
  userLiked: boolean
}

type QuizResult = {
  id: string
  score: number
  totalQuestions: number
  pointsEarned: number
  completedAt: string
  weekNumber: number
  year: number
}

type LeaderboardEntry = {
  userId: string
  name: string
  avatar?: string
  weeklyPoints: number
  totalPoints: number
  rank: number
}

type UserContextType = {
  profile: UserProfile | null
  favorites: FavoriteItem[]
  likes: { [key: string]: LikedItem }
  quizHistory: QuizResult[]
  weeklyLeaderboard: LeaderboardEntry[]
  addToFavorites: (item: Omit<FavoriteItem, "dateAdded">) => void
  removeFromFavorites: (id: string) => void
  isFavorite: (id: string) => boolean
  toggleLike: (id: string) => void
  getLikeCount: (id: string) => number
  isLiked: (id: string) => boolean
  updateProfile: (profile: UserProfile) => Promise<void>
  addQuizResult: (score: number, totalQuestions: number) => Promise<void>
  getWeeklyRank: () => number
  clearUserData: () => void
}

const UserContext = createContext<UserContextType | undefined>(undefined)

// Helper function to get current week number
function getWeekNumber(date: Date): { week: number; year: number } {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  const week = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  return { week, year: date.getFullYear() }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [likes, setLikes] = useState<{ [key: string]: LikedItem }>({})
  const [quizHistory, setQuizHistory] = useState<QuizResult[]>([])
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<LeaderboardEntry[]>([])
  const [mounted, setMounted] = useState(false)

  const { user } = useFirebaseAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Load user data from Firebase when user signs in
  useEffect(() => {
    if (user && mounted) {
      loadUserDataFromFirebase(user.uid)
    } else if (!user && mounted) {
      // User signed out, clear data
      clearUserData()
    }
  }, [user, mounted])

  const loadUserDataFromFirebase = async (uid: string) => {
    try {
      // Load user profile
      const userDoc = await getDoc(doc(db, 'users', uid))
      if (userDoc.exists()) {
        const userData = userDoc.data()
        const profileData: UserProfile = {
          id: uid,
          name: userData.name || user?.displayName || 'Anonymous',
          email: userData.email || user?.email || '',
          avatar: userData.avatar || user?.photoURL,
          joinDate: userData.joinDate || new Date().toISOString(),
          quizPoints: userData.quizPoints || 0,
          weeklyQuizPoints: userData.weeklyQuizPoints || 0,
          totalQuizzesCompleted: userData.totalQuizzesCompleted || 0,
          bestWeeklyScore: userData.bestWeeklyScore || 0
        }
        setProfile(profileData)

        // Load favorites
        if (userData.favorites) {
          setFavorites(userData.favorites)
        }

        // Load quiz history
        if (userData.quizHistory) {
          setQuizHistory(userData.quizHistory)
        }

        // Load likes
        if (userData.likes) {
          setLikes(userData.likes)
        }
      } else {
        // Create new user document with minimal data
        const newProfile: UserProfile = {
          id: uid,
          name: user?.displayName || 'Anonymous',
          email: user?.email || '',
          avatar: user?.photoURL,
          joinDate: new Date().toISOString(),
          quizPoints: 0,
          weeklyQuizPoints: 0,
          totalQuizzesCompleted: 0,
          bestWeeklyScore: 0
        }
        await setDoc(doc(db, 'users', uid), {
          ...newProfile,
          favorites: [],
          likes: {},
          quizHistory: []
        })
        setProfile(newProfile)
        setFavorites([])
        setLikes({})
        setQuizHistory([])
      }

      // Load leaderboard (separate collection)
      await loadLeaderboard()
    } catch (error) {
      console.error('Error loading user data from Firebase:', error)
      // Fallback to localStorage for backward compatibility
      loadFromLocalStorageFallback()
    }
  }

  const loadLeaderboard = async () => {
    try {
      const leaderboardQuery = query(
        collection(db, 'leaderboard'),
        orderBy('weeklyPoints', 'desc'),
        limit(100)
      )
      const querySnapshot = await getDocs(leaderboardQuery)
      const leaderboard: LeaderboardEntry[] = []
      querySnapshot.forEach((doc, index) => {
        const data = doc.data()
        leaderboard.push({
          userId: doc.id,
          name: data.name,
          avatar: data.avatar,
          weeklyPoints: data.weeklyPoints || 0,
          totalPoints: data.totalPoints || 0,
          rank: index + 1
        })
      })
      setWeeklyLeaderboard(leaderboard)
    } catch (error) {
      console.error('Error loading leaderboard:', error)
      setWeeklyLeaderboard([])
    }
  }

  // Fallback to localStorage for migration purposes
  const loadFromLocalStorageFallback = () => {
    const savedProfile = localStorage.getItem("userProfile")
    const savedFavorites = localStorage.getItem("userFavorites")
    const savedLikes = localStorage.getItem("userLikes")
    const savedQuizHistory = localStorage.getItem("quizHistory")
    const savedLeaderboard = localStorage.getItem("weeklyLeaderboard")
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true"
    const profileCompleted = localStorage.getItem("profileCompleted") === "true"

    if (isLoggedIn && savedProfile && profileCompleted) {
      const profileData = JSON.parse(savedProfile)
      setProfile(profileData)
    }
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites))
    }
    if (savedLikes) {
      setLikes(JSON.parse(savedLikes))
    }
    if (savedQuizHistory) {
      setQuizHistory(JSON.parse(savedQuizHistory))
    }
    if (savedLeaderboard) {
      setWeeklyLeaderboard(JSON.parse(savedLeaderboard))
    }
  }

  // Save data to Firebase when state changes
  const saveToFirebase = async () => {
    if (!user || !profile) return
    
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...profile,
        favorites,
        likes,
        quizHistory
      })
    } catch (error) {
      console.error('Error saving to Firebase:', error)
    }
  }

  useEffect(() => {
    if (mounted && user && profile) {
      // Debounce Firebase updates
      const timeoutId = setTimeout(saveToFirebase, 1000)
      return () => clearTimeout(timeoutId)
    }
  }, [profile, favorites, likes, quizHistory, mounted, user])

  const addToFavorites = (item: Omit<FavoriteItem, "dateAdded">) => {
    const newFavorite: FavoriteItem = {
      ...item,
      dateAdded: new Date().toISOString(),
    }
    setFavorites((prev) => [...prev.filter((fav) => fav.id !== item.id), newFavorite])
  }

  const removeFromFavorites = (id: string) => {
    setFavorites((prev) => prev.filter((fav) => fav.id !== id))
  }

  const isFavorite = (id: string) => {
    return favorites.some((fav) => fav.id === id)
  }

  const toggleLike = (id: string) => {
    setLikes((prev) => {
      const current = prev[id] || { id, count: 0, userLiked: false }
      const newCount = current.userLiked ? current.count - 1 : current.count + 1
      return {
        ...prev,
        [id]: {
          ...current,
          count: Math.max(0, newCount),
          userLiked: !current.userLiked,
        },
      }
    })
  }

  const getLikeCount = (id: string) => {
    return likes[id]?.count || 0
  }

  const isLiked = (id: string) => {
    return likes[id]?.userLiked || false
  }

  const addQuizResult = async (score: number, totalQuestions: number) => {
    if (!profile) return

    const now = new Date()
    const { week, year } = getWeekNumber(now)
    const pointsEarned = score * 10 // 10 points per correct answer

    const newQuizResult: QuizResult = {
      id: `quiz-${Date.now()}`,
      score,
      totalQuestions,
      pointsEarned,
      completedAt: now.toISOString(),
      weekNumber: week,
      year,
    }

    setQuizHistory((prev) => [...prev, newQuizResult])

    // Update user profile with new points
    setProfile((prev) => {
      if (!prev) return null

      const newWeeklyPoints = prev.weeklyQuizPoints + pointsEarned
      return {
        ...prev,
        quizPoints: prev.quizPoints + pointsEarned,
        weeklyQuizPoints: newWeeklyPoints,
        totalQuizzesCompleted: prev.totalQuizzesCompleted + 1,
        bestWeeklyScore: Math.max(prev.bestWeeklyScore, newWeeklyPoints),
      }
    })

    // Update leaderboard - use current profile state
    const currentProfile = profile
    let updatedLeaderboard: LeaderboardEntry[] = []
    
    setWeeklyLeaderboard((prev) => {
      const userIndex = prev.findIndex((entry) => entry.userId === currentProfile.id)
      let newLeaderboard = [...prev]

      if (userIndex >= 0) {
        // Update existing user
        newLeaderboard[userIndex] = {
          ...newLeaderboard[userIndex],
          weeklyPoints: newLeaderboard[userIndex].weeklyPoints + pointsEarned,
          totalPoints: newLeaderboard[userIndex].totalPoints + pointsEarned,
        }
      } else {
        // Add new user to leaderboard
        newLeaderboard.push({
          userId: currentProfile.id,
          name: currentProfile.name,
          avatar: currentProfile.avatar,
          weeklyPoints: pointsEarned,
          totalPoints: pointsEarned,
          rank: 0, // Will be calculated below
        })
      }

      // Sort by weekly points and update ranks
      newLeaderboard.sort((a, b) => b.weeklyPoints - a.weeklyPoints)
      newLeaderboard = newLeaderboard.map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }))

      updatedLeaderboard = newLeaderboard
      return newLeaderboard
    })

    // Update leaderboard in Firebase (outside of state setter)
    if (user && currentProfile) {
      try {
        const userEntry = updatedLeaderboard.find(entry => entry.userId === user.uid)
        if (userEntry) {
          await setDoc(doc(db, 'leaderboard', user.uid), {
            name: currentProfile.name,
            avatar: currentProfile.avatar,
            weeklyPoints: userEntry.weeklyPoints,
            totalPoints: userEntry.totalPoints,
            updatedAt: new Date().toISOString()
          })
        }
      } catch (error) {
        console.error('Error updating leaderboard in Firebase:', error)
      }
    }
  }

  const getWeeklyRank = () => {
    if (!profile) return 0
    const userEntry = weeklyLeaderboard.find((entry) => entry.userId === profile.id)
    return userEntry?.rank || 0
  }

  const updateProfile = async (newProfile: UserProfile) => {
    setProfile(newProfile)
    
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...newProfile,
          profileCompleted: true,
          updatedAt: new Date().toISOString()
        })
      } catch (error) {
        console.error('Error updating profile in Firebase:', error)
        // Fallback to localStorage
        localStorage.setItem("userProfile", JSON.stringify(newProfile))
        localStorage.setItem("profileCompleted", "true")
      }
    }
  }

  const clearUserData = () => {
    setProfile(null)
    setFavorites([])
    setQuizHistory([])
    setWeeklyLeaderboard([])
    // Reset likes to not show user as having liked anything
    const resetLikes = Object.fromEntries(
      Object.entries(likes).map(([key, value]) => [key, { ...value, userLiked: false }]),
    )
    setLikes(resetLikes)
    
    // Clean up localStorage for migration
    localStorage.removeItem("userProfile")
    localStorage.removeItem("userFavorites")
    localStorage.removeItem("quizHistory")
    localStorage.removeItem("profileCompleted")
    localStorage.removeItem("isLoggedIn")
    localStorage.removeItem("userLikes")
    localStorage.removeItem("weeklyLeaderboard")
  }

  return (
    <UserContext.Provider
      value={{
        profile,
        favorites,
        likes,
        quizHistory,
        weeklyLeaderboard,
        addToFavorites,
        removeFromFavorites,
        isFavorite,
        toggleLike,
        getLikeCount,
        isLiked,
        updateProfile,
        addQuizResult,
        getWeeklyRank,
        clearUserData,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider")
  }
  return context
}
