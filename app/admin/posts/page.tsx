"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { FileText, Plus, Search, Filter, Edit, Trash2, Eye, Calendar, User, Tag, Save, X, Globe, Upload, Image as ImageIcon, Music, EyeOff, Settings } from "lucide-react"
import AdminRouteGuard from '@/components/admin-route-guard'
import { useAdminAuth } from '@/hooks/use-admin-auth'
import { useFirebaseAuth } from "@/components/firebase-auth-provider"
import { BlogPostsAdmin, BlogPost, POST_CATEGORIES, uploadFile, generateSlug } from "@/lib/firebase-admin"
import { toast } from "sonner"

export default function PostsPage() {
  const router = useRouter()
  const { user: adminUser } = useAdminAuth()
  const { user } = useFirebaseAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [filteredPosts, setFilteredPosts] = useState<BlogPost[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [contentTypeFilter, setContentTypeFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showEditor, setShowEditor] = useState(false)
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [postToDelete, setPostToDelete] = useState<string | null>(null)
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false)
  const [postToManageSection, setPostToManageSection] = useState<BlogPost | null>(null)

  // Editor state
  const [editorData, setEditorData] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "AI Stories",
    content_type: "story" as "story" | "news" | "tool" | "article" | "hero" | "featured_ai_fictions" | "digital_products" | "ai_tool" | "carousel_item" | "featured_story" | "static_news",
    published: false,
    featured: false,
    slug: "",
    tags: [] as string[],
    tagInput: "",
    thumbnailFile: null as File | null,
    video_url: "",
    audioFile: null as File | null,
    // Product-specific fields
    price: "",
    preview_url: "",
    buy_url: "",
    product_features: [] as string[],
    featureInput: "",
    // Section visibility controls
    sections: {
      stories: true,        // AI Stories section
      news: false,         // News & Articles section  
      tools: false,        // Best AI Tools section
      products: false,     // Digital Products section
      hero: false,         // Hero section
      homepage: true,      // Main homepage
      collections: true   // Collections/Browse section
    }
  })

  const contentTypes = [
    { value: "story", label: "AI Story", icon: "📖" },
    { value: "news", label: "News Article", icon: "📢" },
    { value: "tool", label: "AI Tool Review", icon: "⚡" },
    { value: "ai_tool", label: "AI Tool (Homepage)", icon: "🤖" },
    { value: "carousel_item", label: "Carousel Item", icon: "🎠" },
    { value: "featured_story", label: "Featured Story", icon: "⭐" },
    { value: "static_news", label: "Static News", icon: "📰" },
    { value: "article", label: "Article", icon: "📝" },
    { value: "hero", label: "Hero Section", icon: "🎯" },
    { value: "featured_ai_fictions", label: "Featured AI Fictions", icon: "🎭" },
    { value: "digital_products", label: "Digital Products", icon: "💎" },
  ]

  const availableSections = [
    { key: "stories", label: "AI Stories", description: "AI stories and fiction content", icon: "📖", path: "/ai-stories" },
    { key: "news", label: "News & Articles", description: "News articles and general content", icon: "📢", path: "/news" },
    { key: "tools", label: "Best AI Tools", description: "AI tool reviews and recommendations", icon: "⚡", path: "/best-of-ai" },
    { key: "best_ai_tools", label: "Homepage AI Tools", description: "AI tools displayed on homepage", icon: "🤖", path: "/" },
    { key: "products", label: "Digital Products", description: "Digital products and services", icon: "💎", path: "/products" },
    { key: "hero", label: "Hero Section", description: "Main homepage hero content", icon: "🎯", path: "/" },
    { key: "featured_collection", label: "Featured Collection", description: "Homepage featured collection section", icon: "⭐", path: "/" },
    { key: "homepage", label: "Main Homepage", description: "General homepage content", icon: "🏠", path: "/" },
    { key: "collections", label: "Collections/Browse", description: "General content browsing", icon: "📚", path: "/collections" },
  ]

  // Helper function to convert content_type and hidden_from_sections to sections object
  const getDefaultSections = (contentType: string, hiddenFromSections: string[] = []) => {
    const sections = {
      stories: false,
      news: false, 
      tools: false,
      products: false,
      hero: false,
      featured_collection: true, // Show in featured collection by default
      homepage: true,  // Show on homepage by default
      collections: true // Show in collections by default
    }

    // Set appropriate default section based on content type
    switch (contentType) {
      case 'story':
      case 'featured_ai_fictions':
        sections.stories = true
        break
      case 'news':
      case 'article':
        sections.news = true
        break
      case 'tool':
        sections.tools = true
        break
      case 'digital_products':
        sections.products = true
        break
      case 'hero':
        sections.hero = true
        break
    }

    // Apply hidden sections (invert the logic)
    hiddenFromSections.forEach(section => {
      if (section in sections) {
        (sections as any)[section] = false
      }
    })

    return sections
  }

  // Helper function to convert sections object back to hidden_from_sections array
  const getSectionsAsHidden = (sections: any) => {
    const hiddenSections: string[] = []
    
    Object.keys(sections).forEach(sectionKey => {
      if (!sections[sectionKey]) { // If section is disabled, add to hidden list
        hiddenSections.push(sectionKey)
      }
    })
    
    return hiddenSections
  }

  // Load posts from Firebase
  const loadPosts = async () => {
    try {
      setIsLoading(true)
      const firebasePosts = await BlogPostsAdmin.getAllPosts()
      setPosts(firebasePosts)
    } catch (error) {
      console.error('Error loading posts:', error)
      toast.error('Failed to load posts')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (adminUser) {
      loadPosts()
    }
  }, [adminUser])

  useEffect(() => {
    let filtered = posts

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (post) =>
          post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (post.excerpt && post.excerpt.toLowerCase().includes(searchTerm.toLowerCase())) ||
          post.content.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by status
    if (statusFilter !== "all") {
      const isPublished = statusFilter === "published"
      filtered = filtered.filter((post) => post.published === isPublished)
    }

    // Filter by content type
    if (contentTypeFilter !== "all") {
      filtered = filtered.filter((post) => post.content_type === contentTypeFilter)
    }

    // Filter by category
    if (categoryFilter !== "all") {
      filtered = filtered.filter((post) => post.category === categoryFilter)
    }

    setFilteredPosts(filtered)
  }, [posts, searchTerm, statusFilter, contentTypeFilter, categoryFilter])

  const handleCreatePost = () => {
    setEditingPost(null)
    setEditorData({
      title: "",
      excerpt: "",
      content: "",
      category: "AI Stories",
      content_type: "story",
      published: false,
      featured: false,
      slug: "",
      tags: [],
      tagInput: "",
      thumbnailFile: null,
      video_url: "",
      audioFile: null,
      // Product-specific fields
      price: "",
      preview_url: "",
      buy_url: "",
      product_features: [],
      featureInput: "",
      // Section visibility controls
      sections: getDefaultSections("story")
    })
    setShowEditor(true)
  }

  const handleEditPost = (post: BlogPost) => {
    setEditingPost(post)
    setEditorData({
      title: post.title,
      excerpt: post.excerpt || "",
      content: post.content,
      category: post.category,
      content_type: post.content_type,
      published: post.published,
      featured: post.featured || false,
      slug: post.slug,
      tags: post.tags || [],
      tagInput: "",
      thumbnailFile: null,
      video_url: post.video_url || "",
      audioFile: null,
      // Product-specific fields
      price: post.price || "",
      preview_url: post.preview_url || "",
      buy_url: post.buy_url || "",
      product_features: post.product_features || [],
      featureInput: "",
      // Section visibility controls - convert from existing data
      sections: getDefaultSections(post.content_type, post.hidden_from_sections)
    })
    setShowEditor(true)
  }

  const handleSavePost = async () => {
    if (!editorData.title.trim()) {
      toast.error("Please enter a title for the post")
      return
    }

    if (!user) {
      toast.error("You must be logged in to create posts")
      return
    }

    try {
      setIsSaving(true)
      
      // Generate slug from title if not provided
      const slug = editorData.slug.trim() || generateSlug(editorData.title)

      let thumbnailUrl = ""
      let videoUrl = ""
      let audioUrl = ""

      // Upload media file (image or video) if provided
      if (editorData.thumbnailFile) {
        try {
          const isVideo = editorData.thumbnailFile.type.startsWith('video/')
          const folder = isVideo ? 'videos' : 'thumbnails'
          const mediaType = isVideo ? 'Video' : 'Thumbnail'
          
          console.log(`Uploading ${mediaType.toLowerCase()}...`, editorData.thumbnailFile.name, editorData.thumbnailFile.size, 'bytes')
          const uploadedUrl = await uploadFile(editorData.thumbnailFile, folder, user.uid)
          
          if (isVideo) {
            videoUrl = uploadedUrl
            console.log('Video uploaded successfully:', videoUrl)
            toast.success('Video uploaded successfully!')
          } else {
            thumbnailUrl = uploadedUrl
            console.log('Thumbnail uploaded successfully:', thumbnailUrl)
            toast.success('Thumbnail uploaded successfully!')
          }
        } catch (error) {
          console.error('Media upload failed:', error)
          console.error('Full error:', error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          const mediaType = editorData.thumbnailFile.type.startsWith('video/') ? 'Video' : 'Thumbnail'
          toast.error(`${mediaType} upload failed: ${errorMessage}`)
          // Continue with post creation even if media upload fails
        }
      }

      // Upload audio if provided  
      if (editorData.audioFile) {
        try {
          console.log('Uploading audio...', editorData.audioFile.name, editorData.audioFile.size, 'bytes')
          audioUrl = await uploadFile(editorData.audioFile, 'audio', user.uid)
          console.log('Audio uploaded successfully:', audioUrl)
          toast.success('Audio uploaded successfully!')
        } catch (error) {
          console.error('Audio upload failed:', error)
          console.error('Full error:', error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          toast.error(`Audio upload failed: ${errorMessage}`)
          // Continue with post creation even if audio upload fails
        }
      }

      // Convert sections to hidden_from_sections for backward compatibility
      const hiddenFromSections = getSectionsAsHidden(editorData.sections)

      const postData: Omit<BlogPost, 'id'> = {
        title: editorData.title.trim(),
        excerpt: editorData.excerpt.trim() || undefined,
        content: editorData.content.trim(),
        category: editorData.category,
        content_type: editorData.content_type,
        published: editorData.published,
        featured: editorData.featured,
        slug: slug,
        author_id: user.uid,
        author_name: user.displayName || user.email || 'Admin',
        tags: editorData.tags,
        thumbnail_url: thumbnailUrl || editingPost?.thumbnail_url,
        video_url: videoUrl || editorData.video_url.trim() || editingPost?.video_url || undefined,
        audio_url: audioUrl || editingPost?.audio_url,
        hidden_from_sections: hiddenFromSections, // Convert sections to hidden format
        // Product-specific fields (only include if content_type is digital_products and values exist)
        ...(editorData.content_type === 'digital_products' && {
          ...(editorData.price.trim() && { price: editorData.price.trim() }),
          ...(editorData.preview_url.trim() && { preview_url: editorData.preview_url.trim() }),
          ...(editorData.buy_url.trim() && { buy_url: editorData.buy_url.trim() }),
          ...(editorData.product_features.length > 0 && { product_features: editorData.product_features }),
        }),
      }

      if (editingPost) {
        // Update existing post
        await BlogPostsAdmin.updatePost(editingPost.id!, postData)
        toast.success("✅ Post updated successfully!", {
          description: "Your changes have been saved and are now live.",
          duration: 4000,
        })
      } else {
        // Create new post
        await BlogPostsAdmin.createPost(postData)
        toast.success("🎉 Post created successfully!", {
          description: "Your new post has been published and is now visible to readers.",
          duration: 4000,
        })
      }

      // Reload posts
      await loadPosts()
      
      setShowEditor(false)
      setEditingPost(null)
    } catch (error) {
      console.error('Error saving post:', error)
      toast.error('Failed to save post. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeletePost = async (id: string) => {
    try {
      await BlogPostsAdmin.deletePost(id)
      toast.success("Post deleted successfully!")
      
      // Reload posts
      await loadPosts()
      
      setDeleteDialogOpen(false)
      setPostToDelete(null)
    } catch (error) {
      console.error('Error deleting post:', error)
      toast.error('Failed to delete post. Please try again.')
    }
  }

  const handleHideFromSection = async (postId: string, sectionName: string) => {
    try {
      await BlogPostsAdmin.hidePostFromSection(postId, sectionName)
      toast.success(`Post hidden from ${sectionName} section!`)
      await loadPosts()
    } catch (error) {
      console.error('Error hiding post from section:', error)
      toast.error('Failed to hide post from section. Please try again.')
    }
  }

  const handleShowInSection = async (postId: string, sectionName: string) => {
    try {
      await BlogPostsAdmin.showPostInSection(postId, sectionName)
      toast.success(`Post shown in ${sectionName} section!`)
      await loadPosts()
    } catch (error) {
      console.error('Error showing post in section:', error)
      toast.error('Failed to show post in section. Please try again.')
    }
  }

  const handleToggleStatus = async (id: string) => {
    try {
      const post = posts.find(p => p.id === id)
      if (!post) return

      await BlogPostsAdmin.updatePost(id, { published: !post.published })
      toast.success(`Post ${post.published ? 'unpublished' : 'published'} successfully!`)
      
      // Reload posts
      await loadPosts()
    } catch (error) {
      console.error('Error updating post status:', error)
      toast.error('Failed to update post status. Please try again.')
    }
  }

  const addTag = () => {
    if (editorData.tagInput.trim() && !editorData.tags.includes(editorData.tagInput.trim())) {
      setEditorData(prev => ({
        ...prev,
        tags: [...prev.tags, prev.tagInput.trim()],
        tagInput: ""
      }))
    }
  }

  const removeTag = (tagToRemove: string) => {
    setEditorData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const addFeature = () => {
    if (editorData.featureInput.trim() && !editorData.product_features.includes(editorData.featureInput.trim())) {
      setEditorData(prev => ({
        ...prev,
        product_features: [...prev.product_features, prev.featureInput.trim()],
        featureInput: ""
      }))
    }
  }

  const removeFeature = (featureToRemove: string) => {
    setEditorData(prev => ({
      ...prev,
      product_features: prev.product_features.filter(feature => feature !== featureToRemove)
    }))
  }

  const getStatusColor = (published: boolean) => {
    return published 
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
  }


  return (
    <AdminRouteGuard>
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <FileText className="h-6 w-6 text-red-600" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Posts Management</h1>
              <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                {filteredPosts.length} posts
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={handleCreatePost} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                New Post
              </Button>
              <Button onClick={() => router.push("/admin")} variant="outline">
                Back to Dashboard
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters & Search
            </CardTitle>
            <CardDescription>Filter and search through your blog posts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search posts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
              <Select value={contentTypeFilter} onValueChange={setContentTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Content type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {contentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.icon} {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {POST_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                  setContentTypeFilter("all")
                  setCategoryFilter("all")
                }}
                variant="outline"
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Posts</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{posts.length}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Published</p>
                  <p className="text-2xl font-bold text-green-600">
                    {posts.filter((post) => post.published === true).length}
                  </p>
                </div>
                <Globe className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Drafts</p>
                  <p className="text-2xl font-bold text-gray-600">
                    {posts.filter((post) => post.published === false).length}
                  </p>
                </div>
                <Edit className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Views</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {posts.reduce((total, post) => total + (post.view_count || 0), 0).toLocaleString()}
                  </p>
                </div>
                <Eye className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Posts List */}
        <Card>
          <CardHeader>
            <CardTitle>All Posts ({filteredPosts.length})</CardTitle>
            <CardDescription>Manage your blog posts and articles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="font-medium text-gray-900 dark:text-white">{post.title}</h3>
                      <Badge className={getStatusColor(post.published)}>{post.published ? 'published' : 'draft'}</Badge>
                      <Badge variant="outline" className="text-xs">
                        {contentTypes.find(ct => ct.value === post.content_type)?.icon} {post.content_type}
                      </Badge>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                        {post.category}
                      </Badge>
                      {post.featured && (
                        <Badge className="bg-yellow-100 text-yellow-800 text-xs">Featured</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">{post.excerpt}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mb-2">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {post.author_name || 'Admin'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {post.created_at ? new Date(post.created_at.seconds * 1000).toLocaleDateString() : 'N/A'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {post.view_count || 0}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {post.audio_url && (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                          🎵 Audio Available
                        </Badge>
                      )}
                      {post.thumbnail_url && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                          🖼️ Thumbnail
                        </Badge>
                      )}
                      {post.content_type === 'digital_products' && post.price && (
                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700">
                          💰 {post.price}
                        </Badge>
                      )}
                      {post.content_type === 'digital_products' && post.product_features && post.product_features.length > 0 && (
                        <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700">
                          ✨ {post.product_features.length} features
                        </Badge>
                      )}
                      {post.content_type === 'hero' && (
                        <Badge variant="outline" className="text-xs bg-red-50 text-red-700">
                          🎯 Hero Story
                        </Badge>
                      )}
                      {post.content_type === 'featured_ai_fictions' && (
                        <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700">
                          🎭 Featured Fiction
                        </Badge>
                      )}
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex gap-1">
                          {post.tags.slice(0, 3).map(tag => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              #{tag}
                            </Badge>
                          ))}
                          {post.tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{post.tags.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleStatus(post.id!)}
                      className={`flex items-center gap-1 ${
                        post.published
                          ? "text-orange-600 hover:text-orange-700"
                          : "text-green-600 hover:text-green-700"
                      }`}
                    >
                      {post.published ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditPost(post)}
                      className="flex items-center gap-1"
                    >
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPostToManageSection(post)
                        setSectionDialogOpen(true)
                      }}
                      className="flex items-center gap-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    >
                      <Settings className="h-4 w-4" />
                      Sections
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPostToDelete(post.id!)
                        setDeleteDialogOpen(true)
                      }}
                      className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}

              {filteredPosts.length === 0 && (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 mb-2">
                    {searchTerm || statusFilter !== "all" || contentTypeFilter !== "all" || categoryFilter !== "all"
                      ? "No posts found matching your criteria."
                      : "No posts yet. Create your first post!"}
                  </p>
                  {!searchTerm && statusFilter === "all" && contentTypeFilter === "all" && categoryFilter === "all" && (
                    <Button onClick={handleCreatePost} className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Your First Post
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Post Editor Dialog */}
      <Dialog open={showEditor} onOpenChange={setShowEditor}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPost ? "Edit Post" : "Create New Post"}</DialogTitle>
            <DialogDescription>
              {editingPost ? "Make changes to your post" : "Create a new blog post"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={editorData.title}
                  onChange={(e) => setEditorData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter post title..."
                  className="text-lg font-medium"
                />
              </div>

              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={editorData.excerpt}
                  onChange={(e) => setEditorData((prev) => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Brief description of your post..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  value={editorData.content}
                  onChange={(e) => setEditorData((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your post content here..."
                  rows={12}
                  className="font-mono text-sm"
                />
              </div>

              {/* Media Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="thumbnailFile">Media File (Image or Video)</Label>
                  <Input
                    id="thumbnailFile"
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null
                      setEditorData((prev) => ({ ...prev, thumbnailFile: file }))
                    }}
                  />
                  {editorData.thumbnailFile && (
                    <p className="text-sm text-green-600 mt-1">
                      {editorData.thumbnailFile.type.startsWith('video/') ? (
                        <>
                          <svg className="inline h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4l2-2v6l-2-2v4H7V5z" clipRule="evenodd" />
                          </svg>
                          Video: {editorData.thumbnailFile.name}
                        </>
                      ) : (
                        <>
                          <ImageIcon className="inline h-3 w-3 mr-1" />
                          Image: {editorData.thumbnailFile.name}
                        </>
                      )}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Select an image for thumbnail or a video for direct video display
                  </p>
                </div>

                <div>
                  <Label htmlFor="audioFile">Audio File</Label>
                  <Input
                    id="audioFile"
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null
                      setEditorData((prev) => ({ ...prev, audioFile: file }))
                    }}
                  />
                  {editorData.audioFile && (
                    <p className="text-sm text-green-600 mt-1">
                      <Music className="inline h-3 w-3 mr-1" />
                      {editorData.audioFile.name}
                    </p>
                  )}
                </div>
              </div>

              {/* Video URL */}
              <div>
                <Label htmlFor="videoUrl">Video URL (Optional)</Label>
                <Input
                  id="videoUrl"
                  type="url"
                  value={editorData.video_url}
                  onChange={(e) => setEditorData((prev) => ({ ...prev, video_url: e.target.value }))}
                  placeholder="https://youtube.com/watch?v=... or direct video URL"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Supports YouTube, Vimeo, or direct video URLs. Video will show with play button over thumbnail.
                </p>
              </div>

              {/* Tags */}
              <div>
                <Label>Tags</Label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={editorData.tagInput}
                    onChange={(e) => setEditorData(prev => ({ ...prev, tagInput: e.target.value }))}
                    placeholder="Add a tag..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  />
                  <Button type="button" onClick={addTag} size="sm">Add</Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {editorData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                      #{tag} <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Digital Product Fields */}
              {editorData.content_type === 'digital_products' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price">Price</Label>
                      <Input
                        id="price"
                        value={editorData.price}
                        onChange={(e) => setEditorData(prev => ({ ...prev, price: e.target.value }))}
                        placeholder="$29.99"
                      />
                    </div>
                    <div>
                      <Label htmlFor="preview_url">Preview URL</Label>
                      <Input
                        id="preview_url"
                        value={editorData.preview_url}
                        onChange={(e) => setEditorData(prev => ({ ...prev, preview_url: e.target.value }))}
                        placeholder="https://example.com/preview"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="buy_url">Buy/Purchase URL</Label>
                    <Input
                      id="buy_url"
                      value={editorData.buy_url}
                      onChange={(e) => setEditorData(prev => ({ ...prev, buy_url: e.target.value }))}
                      placeholder="https://example.com/buy"
                    />
                  </div>

                  <div>
                    <Label>Product Features</Label>
                    <div className="flex gap-2 mb-2">
                      <Input
                        value={editorData.featureInput}
                        onChange={(e) => setEditorData(prev => ({ ...prev, featureInput: e.target.value }))}
                        placeholder="Add a feature..."
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                      />
                      <Button type="button" onClick={addFeature} size="sm">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {editorData.product_features.map(feature => (
                        <Badge key={feature} variant="outline" className="cursor-pointer" onClick={() => removeFeature(feature)}>
                          ✨ {feature} <X className="h-3 w-3 ml-1" />
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="publishedSwitch"
                  checked={editorData.published}
                  onCheckedChange={(checked) =>
                    setEditorData((prev) => ({ ...prev, published: checked }))
                  }
                />
                <Label htmlFor="publishedSwitch">Published</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="featuredSwitch"
                  checked={editorData.featured}
                  onCheckedChange={(checked) =>
                    setEditorData((prev) => ({ ...prev, featured: checked }))
                  }
                />
                <Label htmlFor="featuredSwitch">Featured</Label>
              </div>

              <div>
                <Label className="text-base font-medium">Section Visibility</Label>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                  Choose where this post should appear on your website
                </p>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {availableSections.map((section) => (
                    <div key={section.key} className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <Switch
                        id={`section-${section.key}`}
                        checked={editorData.sections[section.key as keyof typeof editorData.sections]}
                        onCheckedChange={(checked) => {
                          const newSections = {
                            ...editorData.sections,
                            [section.key]: checked
                          }
                          
                          // Auto-update content type based on primary section
                          let newContentType = editorData.content_type
                          if (checked) {
                            switch (section.key) {
                              case 'stories':
                                newContentType = 'story'
                                break
                              case 'news':
                                newContentType = 'news'
                                break
                              case 'tools':
                                newContentType = 'tool'
                                break
                              case 'products':
                                newContentType = 'digital_products'
                                break
                              case 'hero':
                                newContentType = 'hero'
                                break
                            }
                          }
                          
                          setEditorData((prev) => ({
                            ...prev,
                            sections: newSections,
                            content_type: newContentType
                          }))
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <Label 
                          htmlFor={`section-${section.key}`}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <span>{section.icon}</span>
                          <span className="font-medium">{section.label}</span>
                        </Label>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {section.description} • {section.path}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label>Content Type (Auto-detected)</Label>
                <Select
                  value={editorData.content_type}
                  onValueChange={(value: "story" | "news" | "tool" | "article" | "hero" | "featured_ai_fictions" | "digital_products" | "ai_tool" | "carousel_item" | "featured_story" | "static_news") =>
                    setEditorData((prev) => ({ ...prev, content_type: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {contentTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Content type for categorization and compatibility
                </p>
                {editorData.video_url && (
                  <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md">
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      💡 <strong>Tip:</strong> To show your video in the homepage hero section, select "🎯 Hero Section" as content type.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <Label>Category</Label>
                <Select
                  value={editorData.category}
                  onValueChange={(value) =>
                    setEditorData((prev) => ({ ...prev, category: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {POST_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="slug">URL Slug (optional)</Label>
                <Input
                  id="slug"
                  value={editorData.slug}
                  onChange={(e) => setEditorData((prev) => ({ ...prev, slug: e.target.value }))}
                  placeholder="url-friendly-slug"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditor(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSavePost} disabled={isSaving}>
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {editingPost ? "Update Post" : "Create Post"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Post</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this post? This will also delete all associated comments and likes. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => postToDelete && handleDeletePost(postToDelete)}>
              Delete Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Section Management Dialog */}
      <Dialog open={sectionDialogOpen} onOpenChange={setSectionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Section Visibility</DialogTitle>
            <DialogDescription>
              Control which sections this post appears in: "{postToManageSection?.title}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {postToManageSection && (
              <>
                {/* Show ALL available sections where this content type can appear */}
                
                {/* News & Articles Section - Available for news, article content types */}
                {(postToManageSection.content_type === 'news' || postToManageSection.content_type === 'article') && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">News & Articles</div>
                      <div className="text-sm text-gray-500">Homepage and News page</div>
                    </div>
                    {postToManageSection.hidden_from_sections?.includes('news') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShowInSection(postToManageSection.id!, 'news')}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleHideFromSection(postToManageSection.id!, 'news')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </Button>
                    )}
                  </div>
                )}

                {/* AI Stories Section - Available for story, featured_ai_fictions content types */}
                {(postToManageSection.content_type === 'story' || postToManageSection.content_type === 'featured_ai_fictions') && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">AI Stories</div>
                      <div className="text-sm text-gray-500">Homepage and Stories page</div>
                    </div>
                    {postToManageSection.hidden_from_sections?.includes('stories') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShowInSection(postToManageSection.id!, 'stories')}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleHideFromSection(postToManageSection.id!, 'stories')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </Button>
                    )}
                  </div>
                )}

                {/* Best AI Tools Section - Available for tool content type */}
                {postToManageSection.content_type === 'tool' && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">Best AI Tools</div>
                      <div className="text-sm text-gray-500">Homepage and Tools page</div>
                    </div>
                    {postToManageSection.hidden_from_sections?.includes('tools') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShowInSection(postToManageSection.id!, 'tools')}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleHideFromSection(postToManageSection.id!, 'tools')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </Button>
                    )}
                  </div>
                )}

                {/* Digital Products Section - Available for digital_products content type */}
                {postToManageSection.content_type === 'digital_products' && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">Digital Products</div>
                      <div className="text-sm text-gray-500">Homepage and Products page</div>
                    </div>
                    {postToManageSection.hidden_from_sections?.includes('products') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShowInSection(postToManageSection.id!, 'products')}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleHideFromSection(postToManageSection.id!, 'products')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </Button>
                    )}
                  </div>
                )}

                {/* Hero Section - Available for hero content type */}
                {postToManageSection.content_type === 'hero' && (
                  <div className="flex items-center justify-between p-3 border rounded-lg bg-red-50 dark:bg-red-900/20">
                    <div>
                      <div className="font-medium">Hero Section</div>
                      <div className="text-sm text-gray-500">Main homepage hero content</div>
                    </div>
                    {postToManageSection.hidden_from_sections?.includes('hero') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShowInSection(postToManageSection.id!, 'hero')}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleHideFromSection(postToManageSection.id!, 'hero')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </Button>
                    )}
                  </div>
                )}

                {/* Main Homepage - ALL content types can be hidden from main homepage */}
                <div className="flex items-center justify-between p-3 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
                  <div>
                    <div className="font-medium">Main Homepage</div>
                    <div className="text-sm text-gray-500">Featured content section on homepage</div>
                  </div>
                  {postToManageSection.hidden_from_sections?.includes('homepage') ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleShowInSection(postToManageSection.id!, 'homepage')}
                      className="text-green-600 hover:text-green-700"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Show
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleHideFromSection(postToManageSection.id!, 'homepage')}
                      className="text-red-600 hover:text-red-700"
                    >
                      <EyeOff className="h-4 w-4 mr-1" />
                      Hide
                    </Button>
                  )}
                </div>

                {/* Collections/Browse Section - ALL content types can be shown in collections */}
                <div className="flex items-center justify-between p-3 border rounded-lg bg-green-50 dark:bg-green-900/20">
                  <div>
                    <div className="font-medium">Collections/Browse</div>
                    <div className="text-sm text-gray-500">General content browsing section</div>
                  </div>
                  {postToManageSection.hidden_from_sections?.includes('collections') ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleShowInSection(postToManageSection.id!, 'collections')}
                      className="text-green-600 hover:text-green-700"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Show
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleHideFromSection(postToManageSection.id!, 'collections')}
                      className="text-red-600 hover:text-red-700"
                    >
                      <EyeOff className="h-4 w-4 mr-1" />
                      Hide
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSectionDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AdminRouteGuard>
  )
}