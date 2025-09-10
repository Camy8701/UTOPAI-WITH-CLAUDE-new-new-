"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import AdminRouteGuard from "@/components/admin-route-guard"
import { useAdminAuth } from "@/hooks/use-admin-auth"
import { useFirebasePosts } from "@/hooks/use-firebase-posts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  BarChart3,
  FileText,
  Users,
  Eye,
  MessageSquare,
  TrendingUp,
  Settings,
  Shield,
  ImageIcon,
  Activity,
  Plus,
  Calendar,
  Globe,
  Edit3,
  Trash2,
  Upload,
  Save,
  X,
  Eye as EyeIcon,
  EyeOff,
  ArrowLeft,
  RotateCw,
  Star,
  Newspaper,
  Wrench,
  Home,
} from "lucide-react"
import Image from "next/image"
import { BlogPost, BlogPostsAdmin } from "@/lib/firebase-admin"
import { toast } from "sonner"

interface SectionConfig {
  key: string
  name: string
  description: string
  icon: React.ReactNode
  contentType: string
  maxItems?: number
  allowHeroEdit?: boolean
}

const sections: SectionConfig[] = [
  {
    key: "hero",
    name: "Hero Section",
    description: "Main homepage hero banner with background image and title",
    icon: <Home className="h-6 w-6" />,
    contentType: "hero",
    maxItems: 1,
    allowHeroEdit: true
  },
  {
    key: "featured_carousel", 
    name: "Featured Carousel",
    description: "Auto-scrolling carousel with featured AI fiction stories",
    icon: <RotateCw className="h-6 w-6" />,
    contentType: "carousel_item",
    maxItems: 6
  },
  {
    key: "featured_stories",
    name: "Featured Stories",
    description: "Curated collection of outstanding AI narratives", 
    icon: <Star className="h-6 w-6" />,
    contentType: "featured_story",
    maxItems: 6
  },
  {
    key: "ai_tools",
    name: "Homepage AI Tools",
    description: "AI tools displayed in the Best AI Tools section",
    icon: <Wrench className="h-6 w-6" />,
    contentType: "ai_tool",
    maxItems: 6
  },
  {
    key: "static_news",
    name: "News Articles", 
    description: "Static news articles and industry updates",
    icon: <Newspaper className="h-6 w-6" />,
    contentType: "static_news",
    maxItems: 8
  }
]

export default function SectionsManager() {
  const [selectedSection, setSelectedSection] = useState<string | null>(null)
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [heroImage, setHeroImage] = useState<string>("")
  const [heroTitle, setHeroTitle] = useState<string>("")

  // Get section posts based on selected section
  const sectionConfig = sections.find(s => s.key === selectedSection)
  const { posts: sectionPosts, loading, refetch } = useFirebasePosts({
    published: true,
    contentType: sectionConfig?.contentType as any,
    limit: sectionConfig?.maxItems || 10
  })

  const [editFormData, setEditFormData] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "",
    thumbnail_url: "",
    video_url: "",
    audio_url: "",
    tool_url: "",
    tool_features: [] as string[],
    featured: false,
    published: true
  })

  const resetForm = () => {
    setEditFormData({
      title: "",
      excerpt: "",
      content: "",
      category: "",
      thumbnail_url: "",
      video_url: "",
      audio_url: "",
      tool_url: "",
      tool_features: [],
      featured: false,
      published: true
    })
    setEditingPost(null)
    setIsCreating(false)
  }

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post)
    setEditFormData({
      title: post.title,
      excerpt: post.excerpt || "",
      content: post.content,
      category: post.category,
      thumbnail_url: post.thumbnail_url || "",
      video_url: post.video_url || "",
      audio_url: post.audio_url || "",
      tool_url: post.tool_url || "",
      tool_features: post.tool_features || [],
      featured: post.featured || false,
      published: post.published
    })
  }

  const handleSave = async () => {
    if (!sectionConfig) return

    try {
      const postData = {
        ...editFormData,
        content_type: sectionConfig.contentType as any,
        slug: editFormData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        author_id: "admin",
        author_name: "Admin",
        tags: [],
        read_time: Math.max(1, Math.ceil(editFormData.content.length / 200))
      }

      if (editingPost && editingPost.id) {
        await BlogPostsAdmin.updatePost(editingPost.id, postData)
        toast.success("Item updated successfully!")
      } else {
        await BlogPostsAdmin.createPost(postData)
        toast.success("Item created successfully!")
      }
      
      refetch()
      resetForm()
    } catch (error) {
      console.error("Error saving item:", error)
      toast.error("Failed to save item")
    }
  }

  const handleDelete = async (post: BlogPost) => {
    if (!post.id || !confirm(`Are you sure you want to delete "${post.title}"?`)) return

    try {
      await BlogPostsAdmin.deletePost(post.id)
      toast.success("Item deleted successfully!")
      refetch()
    } catch (error) {
      console.error("Error deleting item:", error)
      toast.error("Failed to delete item")
    }
  }

  const handleCreateNew = () => {
    resetForm()
    setIsCreating(true)
  }

  return (
    <AdminRouteGuard>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-8">
            <Button 
              variant="outline" 
              onClick={() => window.history.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Admin
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Section Manager</h1>
              <p className="text-gray-600 dark:text-gray-300">
                Manage content across all website sections
              </p>
            </div>
          </div>

          {!selectedSection ? (
            // Section Selection View
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section) => (
                <Card 
                  key={section.key} 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setSelectedSection(section.key)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      {section.icon}
                      <div>
                        <CardTitle className="text-lg">{section.name}</CardTitle>
                        <CardDescription>{section.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">
                        Max {section.maxItems || "∞"} items
                      </Badge>
                      <Button size="sm">
                        Manage →
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            // Section Management View
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedSection(null)}
                    size="sm"
                  >
                    ← Back to Sections
                  </Button>
                  {sectionConfig?.icon}
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {sectionConfig?.name}
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300">
                      {sectionConfig?.description}
                    </p>
                  </div>
                </div>
                <Button onClick={handleCreateNew} className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add New Item
                </Button>
              </div>

              {/* Hero Image Settings */}
              {sectionConfig?.allowHeroEdit && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle>Hero Settings</CardTitle>
                    <CardDescription>
                      Manage the hero section background and title
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Hero Background Image URL</Label>
                      <Input
                        value={heroImage}
                        onChange={(e) => setHeroImage(e.target.value)}
                        placeholder="/images/hero-ai-cinema.webp"
                      />
                    </div>
                    <div>
                      <Label>Hero Title</Label>
                      <Input
                        value={heroTitle}
                        onChange={(e) => setHeroTitle(e.target.value)}
                        placeholder="My Best Friend Used AI to Steal My Husband"
                      />
                    </div>
                    <Button>Save Hero Settings</Button>
                  </CardContent>
                </Card>
              )}

              {/* Section Items */}
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600 dark:text-gray-300">Loading items...</p>
                  </div>
                ) : sectionPosts?.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <p className="text-gray-600 dark:text-gray-300 mb-4">
                        No items found for this section.
                      </p>
                      <Button onClick={handleCreateNew}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create First Item
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  sectionPosts?.map((post) => (
                    <Card key={post.id}>
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          {post.thumbnail_url && (
                            <div className="relative w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
                              <Image
                                src={post.thumbnail_url}
                                alt={post.title}
                                fill
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                                  {post.title}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                  {post.excerpt}
                                </p>
                                <div className="flex items-center gap-2 mt-2">
                                  <Badge variant={post.published ? "default" : "secondary"}>
                                    {post.published ? "Published" : "Draft"}
                                  </Badge>
                                  {post.featured && (
                                    <Badge variant="outline">Featured</Badge>
                                  )}
                                  <span className="text-xs text-gray-500">
                                    {post.category}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEdit(post)}
                                >
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDelete(post)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Edit/Create Dialog */}
          <Dialog open={!!editingPost || isCreating} onOpenChange={(open) => !open && resetForm()}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingPost ? "Edit Item" : "Create New Item"}
                </DialogTitle>
                <DialogDescription>
                  {editingPost ? "Update the item details" : `Add a new item to ${sectionConfig?.name}`}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={editFormData.title}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter title"
                  />
                </div>

                <div>
                  <Label>Description/Excerpt</Label>
                  <Textarea
                    value={editFormData.excerpt}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                    placeholder="Brief description"
                    rows={3}
                  />
                </div>

                <div>
                  <Label>Category</Label>
                  <Input
                    value={editFormData.category}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g., AI Tool, Sci-Fi, News"
                  />
                </div>

                <div>
                  <Label>Image URL</Label>
                  <Input
                    value={editFormData.thumbnail_url}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, thumbnail_url: e.target.value }))}
                    placeholder="/images/your-image.jpg"
                  />
                </div>

                <div>
                  <Label>Video URL (Optional)</Label>
                  <Input
                    value={editFormData.video_url}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, video_url: e.target.value }))}
                    placeholder="https://youtube.com/watch?v=... or direct video URL"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Supports YouTube, Vimeo, or direct video URLs. Video will show with play button over thumbnail.
                  </p>
                </div>

                {sectionConfig?.contentType === "ai_tool" && (
                  <div>
                    <Label>Tool URL (Try Free button)</Label>
                    <Input
                      value={editFormData.tool_url}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, tool_url: e.target.value }))}
                      placeholder="https://example.com"
                    />
                  </div>
                )}

                <div>
                  <Label>Content</Label>
                  <Textarea
                    value={editFormData.content}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Full content or story"
                    rows={6}
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editFormData.published}
                      onCheckedChange={(checked) => 
                        setEditFormData(prev => ({ ...prev, published: checked }))
                      }
                    />
                    <Label>Published</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editFormData.featured}
                      onCheckedChange={(checked) => 
                        setEditFormData(prev => ({ ...prev, featured: checked }))
                      }
                    />
                    <Label>Featured</Label>
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <Button variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button onClick={handleSave}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Item
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </AdminRouteGuard>
  )
}