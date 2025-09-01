# UTOP-AI Blog

A modern AI-focused blog platform built with Next.js, featuring AI stories, news, and interactive content.

## Features

🤖 AI-generated stories and content  
📰 Latest AI news and updates  
🎯 Interactive quizzes and activities  
📱 Responsive design with dark mode  
🔐 Admin dashboard for content management  
🎨 Modern UI with Tailwind CSS and shadcn/ui

## Tech Stack

- **Framework**: Next.js 15.2.4 with App Router
- **Styling**: Tailwind CSS + shadcn/ui components
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth with Google OAuth
- **Deployment**: Netlify
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Firebase account
- Google OAuth credentials

### Installation

1. Clone the repository:
\`\`\`bash
git clone <repository-url>
cd utop-ai-blog
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables:
\`\`\`bash
cp .env.example .env.local
\`\`\`

Fill in your environment variables:
\`\`\`env
# Firebase (Required)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (Server-side)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY_BASE64=your_base64_encoded_private_key

\`\`\`

4. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

5. Open [http://localhost:3001](http://localhost:3001) in your browser.

## Project Structure

\`\`\`
├── app/                    # Next.js app directory
│   ├── admin/             # Admin dashboard pages
│   ├── ai-stories/        # AI stories section
│   ├── news/              # News section
│   ├── collections/       # Content collections
│   ├── quiz/              # Interactive quizzes
│   └── api/               # API routes
├── components/            # Reusable components
│   ├── ui/                # shadcn/ui components
│   └── ...                # Custom components
├── lib/                   # Utility functions and Firebase clients
├── types/                 # TypeScript type definitions
└── public/                # Static assets
\`\`\`

## Key Features

### AI Stories
- Interactive AI-generated narratives
- Story categories and collections
- Reading progress tracking
- Like, comment, and save functionality

### News Section
- Latest AI industry news
- Categorized articles
- Search and filtering

### Admin Dashboard
- Content management system
- User management
- Analytics and reporting
- Media library

### Interactive Elements
- AI quizzes and assessments
- Activity tracking
- User profiles and progress

## Development

### Adding New Components

1. Create component in `components/` directory
2. Export from appropriate index file
3. Add to Storybook if needed

### Database Schema

The application uses Firebase Firestore with the following main collections:
- `posts` - Blog posts and articles
- `users` - User profiles and authentication data
- `comments` - User comments on posts
- `likes` - User likes on posts and comments
- `saved_posts` - User saved posts
- `activities` - User activity tracking
- `admins` - Admin user management

### API Routes

- `/api/admin/*` - Admin authentication and management
- `/api/blog-posts/*` - Post management
- `/api/comments/*` - Comment management
- `/api/likes/*` - Like functionality
- `/api/saved-posts/*` - Saved posts management
- `/api/quiz/*` - Quiz functionality
- `/api/user-stats/*` - User statistics

## Deployment

### Vercel (Recommended)

1. Connect your repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment

1. Build the application:
\`\`\`bash
npm run build
\`\`\`

2. Start the production server:
\`\`\`bash
npm start
\`\`\`

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a pull request

## Environment Variables

See `.env.example` for all required environment variables.

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Contact: support@utopai.blog

## Roadmap

- [ ] Advanced AI content generation
- [ ] Multi-language support
- [ ] Enhanced analytics dashboard
- [ ] Mobile app development
- [ ] API for third-party integrations
// Test webhook deployment
