"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import AdminRouteGuard from '@/components/admin-route-guard'
import { useAdminAuth } from '@/hooks/use-admin-auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Settings, Mail, Lock, Shield, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react"

export default function AdminSettingsPage() {
  const router = useRouter()
  const { user: adminUser } = useAdminAuth()
  const [isLoading, setIsLoading] = useState(true)
  
  // Settings state
  const [currentEmail, setCurrentEmail] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  
  // Verification state
  const [showEmailVerification, setShowEmailVerification] = useState(false)
  const [showPasswordVerification, setShowPasswordVerification] = useState(false)
  const [verificationCode, setVerificationCode] = useState("")
  const [generatedCode, setGeneratedCode] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  
  // Website settings state
  const [websiteHeadline, setWebsiteHeadline] = useState("LATEST AI CHRONICLES")
  const [headlineLoading, setHeadlineLoading] = useState(false)
  const [sectionTitles, setSectionTitles] = useState({
    hero: "LATEST AI CHRONICLES",
    featuredCollection: "Featured Collection",
    aiStories: "AI Stories", 
    newsArticles: "News & Articles Collection",
    bestTools: "Best AI Tools",
    digitalProducts: "Digital Products",
    collections: "Collections",
    quizzes: "AI Knowledge Quiz"
  })
  const [sectionLoading, setSectionLoading] = useState(false)

  useEffect(() => {
    if (adminUser) {
      setCurrentEmail(adminUser.email || "")
    }
    loadWebsiteSettings()
    setIsLoading(false)
  }, [adminUser])

  const loadWebsiteSettings = async () => {
    try {
      const response = await fetch('/api/admin/website-settings')
      const data = await response.json()
      if (data.success) {
        setWebsiteHeadline(data.settings.headline || 'LATEST AI CHRONICLES')
        if (data.settings.sectionTitles) {
          setSectionTitles({
            hero: data.settings.sectionTitles.hero || "LATEST AI CHRONICLES",
            featuredCollection: data.settings.sectionTitles.featuredCollection || "Featured Collection",
            aiStories: data.settings.sectionTitles.aiStories || "AI Stories",
            newsArticles: data.settings.sectionTitles.newsArticles || "News & Articles Collection", 
            bestTools: data.settings.sectionTitles.bestTools || "Best AI Tools",
            digitalProducts: data.settings.sectionTitles.digitalProducts || "Digital Products",
            collections: data.settings.sectionTitles.collections || "Collections",
            quizzes: data.settings.sectionTitles.quizzes || "AI Knowledge Quiz"
          })
        }
      }
    } catch (error) {
      console.error('Error loading website settings:', error)
    }
  }

  const generateVerificationCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
  }

  const sendVerificationEmail = async (email: string, code: string, type: 'email' | 'password') => {
    try {
      const response = await fetch('/api/send-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          code,
          type
        }),
      })

      const data = await response.json()
      
      if (response.ok && data.success) {
        return { success: true }
      } else {
        throw new Error(data.error || 'Failed to send email')
      }
    } catch (error) {
      console.error('Email sending error:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  const handleEmailUpdate = async () => {
    if (!newEmail.trim()) {
      setError("Please enter a new email address")
      return
    }

    if (newEmail === currentEmail) {
      setError("New email must be different from current email")
      return
    }

    const code = generateVerificationCode()
    setGeneratedCode(code)
    
    const emailResult = await sendVerificationEmail("utopaiblog@gmail.com", code, 'email')
    
    if (emailResult.success) {
      setShowEmailVerification(true)
      setSuccess(`Verification code sent to utopaiblog@gmail.com`)
      setError("")
    } else {
      setError(`Failed to send verification email: ${emailResult.error}`)
    }
  }

  const handlePasswordUpdate = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields")
      return
    }

    if (currentPassword !== "Admin123!") {
      setError("Current password is incorrect")
      return
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords don't match")
      return
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters")
      return
    }

    const code = generateVerificationCode()
    setGeneratedCode(code)
    
    const emailResult = await sendVerificationEmail("utopaiblog@gmail.com", code, 'password')
    
    if (emailResult.success) {
      setShowPasswordVerification(true)
      setSuccess(`Verification code sent to utopaiblog@gmail.com`)
      setError("")
    } else {
      setError(`Failed to send verification email: ${emailResult.error}`)
    }
  }

  const verifyAndUpdateEmail = () => {
    if (verificationCode !== generatedCode) {
      setError("Invalid verification code")
      return
    }

    // Note: Email update would be handled through Firebase Auth in production
    // This is a placeholder for admin email management
    setCurrentEmail(newEmail)
    setNewEmail("")
    setShowEmailVerification(false)
    setVerificationCode("")
    setSuccess("Email update verified! In production, this would update the Firebase Auth account.")
    setError("")
  }

  const verifyAndUpdatePassword = () => {
    if (verificationCode !== generatedCode) {
      setError("Invalid verification code")
      return
    }

    // In production, you would update this in your database
    // For now, we'll update the hardcoded value by showing instructions
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setShowPasswordVerification(false)
    setVerificationCode("")
    setSuccess(`Password updated successfully! New password: ${newPassword}. Please update your login page with this new password.`)
    setError("")
  }

  const handleHeadlineUpdate = async () => {
    if (!websiteHeadline.trim()) {
      setError("Please enter a website headline")
      return
    }

    setHeadlineLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch('/api/admin/website-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          headline: websiteHeadline.trim()
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess("Website headline updated successfully!")
        setError("")
      } else {
        setError(data.error || "Failed to update website headline")
      }
    } catch (error) {
      setError("Network error. Please try again.")
      console.error('Error updating headline:', error)
    } finally {
      setHeadlineLoading(false)
    }
  }

  const handleSectionTitleUpdate = async () => {
    setSectionLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch('/api/admin/website-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sectionTitles: sectionTitles
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess("Section titles updated successfully!")
        setError("")
      } else {
        setError(data.error || "Failed to update section titles")
      }
    } catch (error) {
      setError("Network error. Please try again.")
      console.error('Error updating section titles:', error)
    } finally {
      setSectionLoading(false)
    }
  }

  return (
    <AdminRouteGuard>
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Settings className="h-6 w-6 text-red-600" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Settings</h1>
              <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                Super Admin
              </Badge>
            </div>
            <Button onClick={() => router.push("/admin")} variant="outline" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Alerts */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800 dark:text-green-200">{success}</AlertDescription>
          </Alert>
        )}

        {/* Current Admin Info */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Current Admin Account
            </CardTitle>
            <CardDescription>Your current admin account information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</p>
                  <p className="text-gray-900 dark:text-white">{currentEmail}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Lock className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Password</p>
                  <p className="text-gray-900 dark:text-white">••••••••</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Website Settings Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Website Settings
            </CardTitle>
            <CardDescription>Customize your website appearance and content</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="websiteHeadline">Website Headline</Label>
              <Input
                id="websiteHeadline"
                type="text"
                value={websiteHeadline}
                onChange={(e) => setWebsiteHeadline(e.target.value)}
                placeholder="Enter website headline"
                maxLength={100}
              />
              <p className="text-xs text-gray-500 mt-1">
                This appears as the main headline on your website homepage
              </p>
            </div>
            <Button 
              onClick={handleHeadlineUpdate}
              disabled={headlineLoading}
              className="w-full sm:w-auto"
            >
              {headlineLoading ? "Updating..." : "Update Headline"}
            </Button>

            <div className="mt-6 pt-6 border-t">
              <h3 className="font-medium text-lg mb-4">Section Titles</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="heroTitle">Hero Section</Label>
                  <Input
                    id="heroTitle"
                    type="text"
                    value={sectionTitles.hero}
                    onChange={(e) => setSectionTitles({...sectionTitles, hero: e.target.value})}
                    placeholder="Hero section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="featuredCollectionTitle">Featured Collection</Label>
                  <Input
                    id="featuredCollectionTitle"
                    type="text"
                    value={sectionTitles.featuredCollection}
                    onChange={(e) => setSectionTitles({...sectionTitles, featuredCollection: e.target.value})}
                    placeholder="Featured collection title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="aiStoriesTitle">AI Stories</Label>
                  <Input
                    id="aiStoriesTitle"
                    type="text"
                    value={sectionTitles.aiStories}
                    onChange={(e) => setSectionTitles({...sectionTitles, aiStories: e.target.value})}
                    placeholder="AI Stories section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="newsArticlesTitle">News & Articles</Label>
                  <Input
                    id="newsArticlesTitle"
                    type="text"
                    value={sectionTitles.newsArticles}
                    onChange={(e) => setSectionTitles({...sectionTitles, newsArticles: e.target.value})}
                    placeholder="News & Articles section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="bestToolsTitle">Best AI Tools</Label>
                  <Input
                    id="bestToolsTitle"
                    type="text"
                    value={sectionTitles.bestTools}
                    onChange={(e) => setSectionTitles({...sectionTitles, bestTools: e.target.value})}
                    placeholder="Best AI Tools section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="digitalProductsTitle">Digital Products</Label>
                  <Input
                    id="digitalProductsTitle"
                    type="text"
                    value={sectionTitles.digitalProducts}
                    onChange={(e) => setSectionTitles({...sectionTitles, digitalProducts: e.target.value})}
                    placeholder="Digital Products section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="collectionsTitle">Collections</Label>
                  <Input
                    id="collectionsTitle"
                    type="text"
                    value={sectionTitles.collections}
                    onChange={(e) => setSectionTitles({...sectionTitles, collections: e.target.value})}
                    placeholder="Collections section title"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label htmlFor="quizzesTitle">AI Knowledge Quiz</Label>
                  <Input
                    id="quizzesTitle"
                    type="text"
                    value={sectionTitles.quizzes}
                    onChange={(e) => setSectionTitles({...sectionTitles, quizzes: e.target.value})}
                    placeholder="Quiz section title"
                    maxLength={100}
                  />
                </div>
              </div>
              <Button 
                onClick={handleSectionTitleUpdate}
                disabled={sectionLoading}
                className="w-full sm:w-auto mt-4"
              >
                {sectionLoading ? "Updating..." : "Update Section Titles"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Email Update Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Update Email Address
            </CardTitle>
            <CardDescription>Change your admin email address (requires verification)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="newEmail">New Email Address</Label>
              <Input
                id="newEmail"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email address"
              />
            </div>
            <Button onClick={handleEmailUpdate} className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Update Email
            </Button>
          </CardContent>
        </Card>

        {/* Password Update Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Update Password
            </CardTitle>
            <CardDescription>Change your admin password (requires verification)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
            </div>
            <div>
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 8 characters)"
              />
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
            </div>
            <Button onClick={handlePasswordUpdate} className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              Update Password
            </Button>
          </CardContent>
        </Card>
      </main>

      {/* Email Verification Dialog */}
      <Dialog open={showEmailVerification} onOpenChange={setShowEmailVerification}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify Email Change</DialogTitle>
            <DialogDescription>
              A verification code has been sent to utopaiblog@gmail.com. Please enter the code to confirm the email change.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="emailVerificationCode">Verification Code</Label>
              <Input
                id="emailVerificationCode"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEmailVerification(false)}>
              Cancel
            </Button>
            <Button onClick={verifyAndUpdateEmail}>
              Verify & Update Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Verification Dialog */}
      <Dialog open={showPasswordVerification} onOpenChange={setShowPasswordVerification}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify Password Change</DialogTitle>
            <DialogDescription>
              A verification code has been sent to utopaiblog@gmail.com. Please enter the code to confirm the password change.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="passwordVerificationCode">Verification Code</Label>
              <Input
                id="passwordVerificationCode"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordVerification(false)}>
              Cancel
            </Button>
            <Button onClick={verifyAndUpdatePassword}>
              Verify & Update Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AdminRouteGuard>
  )
}