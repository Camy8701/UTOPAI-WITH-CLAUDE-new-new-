import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { promises as fs } from 'fs'
import path from 'path'

interface SectionTitles {
  hero: string
  featuredCollection: string
  aiStories: string
  newsArticles: string
  bestTools: string
  digitalProducts: string
  collections: string
  quizzes: string
}

interface WebsiteSettings {
  headline: string
  sectionTitles: SectionTitles
  updatedAt: string
}

const defaultSettings: WebsiteSettings = {
  headline: 'LATEST AI CHRONICLES',
  sectionTitles: {
    hero: 'LATEST AI CHRONICLES',
    featuredCollection: 'Featured Collection',
    aiStories: 'AI Stories',
    newsArticles: 'News & Articles Collection',
    bestTools: 'Best AI Tools',
    digitalProducts: 'Digital Products',
    collections: 'Collections',
    quizzes: 'AI Knowledge Quiz'
  },
  updatedAt: new Date().toISOString()
}

// File-based storage as fallback when Firebase is not available
const SETTINGS_FILE_PATH = path.join(process.cwd(), 'data', 'website-settings.json')

async function ensureDataDirectory() {
  try {
    const dataDir = path.join(process.cwd(), 'data')
    await fs.mkdir(dataDir, { recursive: true })
  } catch (error) {
    // Directory already exists or created successfully
  }
}

async function loadSettingsFromFile(): Promise<WebsiteSettings> {
  try {
    await ensureDataDirectory()
    const data = await fs.readFile(SETTINGS_FILE_PATH, 'utf8')
    const settings = JSON.parse(data)
    
    // Merge with defaults to ensure all properties exist
    return {
      ...defaultSettings,
      ...settings,
      sectionTitles: {
        ...defaultSettings.sectionTitles,
        ...settings.sectionTitles
      }
    }
  } catch (error) {
    console.log('No settings file found, using defaults')
    return defaultSettings
  }
}

async function saveSettingsToFile(settings: WebsiteSettings): Promise<void> {
  try {
    await ensureDataDirectory()
    await fs.writeFile(SETTINGS_FILE_PATH, JSON.stringify(settings, null, 2), 'utf8')
    console.log('✅ Settings saved to file successfully')
  } catch (error) {
    console.error('❌ Error saving settings to file:', error)
    throw error
  }
}

export async function GET(request: NextRequest) {
  try {
    // Allow public access for reading website settings (needed for frontend)
    console.log('📖 Loading website settings...')

    // Try Firebase first if available
    if (db) {
      try {
        const { doc, getDoc } = await import('firebase/firestore')
        const settingsRef = doc(db, 'website_settings', 'main')
        const settingsSnap = await getDoc(settingsRef)
        
        if (settingsSnap.exists()) {
          console.log('✅ Settings loaded from Firebase')
          return NextResponse.json({ 
            success: true, 
            settings: settingsSnap.data() 
          })
        }
      } catch (firebaseError) {
        console.log('⚠️ Firebase error, falling back to file storage:', firebaseError)
      }
    }

    // Fallback to file-based storage
    const settings = await loadSettingsFromFile()
    console.log('✅ Settings loaded from file storage')
    
    return NextResponse.json({ 
      success: true, 
      settings: settings
    })
    
  } catch (error) {
    console.error('❌ Error fetching website settings:', error)
    // Return default settings on error
    return NextResponse.json({ 
      success: true, 
      settings: defaultSettings
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Basic admin authentication check
    const sessionCookie = request.cookies.get('admin-session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    console.log('💾 Updating website settings with:', body)

    // Load current settings
    const currentSettings = await loadSettingsFromFile()
    
    // Merge new settings with existing ones
    const newSettings: WebsiteSettings = {
      ...currentSettings,
      ...body,
      sectionTitles: {
        ...currentSettings.sectionTitles,
        ...(body.sectionTitles || {})
      },
      updatedAt: new Date().toISOString()
    }

    // Validate headline if provided
    if (body.headline !== undefined) {
      if (!body.headline || typeof body.headline !== 'string') {
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid headline provided' 
        }, { status: 400 })
      }
      newSettings.headline = body.headline.trim()
    }

    // Try Firebase first if available
    if (db) {
      try {
        const { doc, setDoc } = await import('firebase/firestore')
        const settingsRef = doc(db, 'website_settings', 'main')
        await setDoc(settingsRef, newSettings, { merge: true })
        console.log('✅ Settings saved to Firebase')
        
        return NextResponse.json({ 
          success: true, 
          message: 'Website settings updated successfully',
          settings: newSettings
        })
      } catch (firebaseError) {
        console.log('⚠️ Firebase error, falling back to file storage:', firebaseError)
      }
    }

    // Fallback to file-based storage
    await saveSettingsToFile(newSettings)
    
    return NextResponse.json({ 
      success: true, 
      message: 'Website settings updated successfully',
      settings: newSettings
    })
    
  } catch (error) {
    console.error('❌ Error updating website settings:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to update website settings' 
    }, { status: 500 })
  }
}