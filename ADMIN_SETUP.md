# Admin Authentication Setup

This document explains how to set up the secure admin authentication system after removing hardcoded credentials.

## 🚨 Security Improvements

✅ **FIXED VULNERABILITIES:**
- Removed hardcoded admin passwords
- Eliminated client-side admin privilege checks
- Implemented server-side JWT verification
- Added secure httpOnly cookies for session management

## 📋 Setup Instructions

### 1. Generate Firebase Service Account

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`utopaiblog-1af85`)
3. Go to **Project Settings** > **Service Accounts**
4. Click **Generate new private key**
5. Save the JSON file securely

### 2. Update Environment Variables

Update your `.env.local` file with the real service account credentials:

```bash
# Replace with actual values from your service account JSON
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_ACTUAL_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxxxx@utopaiblog-1af85.iam.gserviceaccount.com
```

### 3. Create First Admin User

Since hardcoded credentials are removed, you need to create your first admin user:

**Option A: Using the Setup API (Recommended)**

```bash
curl -X POST http://localhost:3000/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "utopaiblog@gmail.com",
    "password": "YourSecurePassword123!",
    "displayName": "Super Admin"
  }'
```

**Option B: Create via Firebase Console**

1. Go to Firebase Console > Authentication
2. Add user with email `utopaiblog@gmail.com`
3. Then manually add admin record to Firestore (advanced users only)

### 4. Remove Setup Endpoint (Production)

After creating your first admin, remove or secure the setup endpoint:

```typescript
// In app/api/admin/setup/route.ts
// Add authentication check or delete the file entirely
```

## 🔒 How the New System Works

### Authentication Flow

1. **User Login**: Admin enters email/password on login page
2. **Firebase Auth**: Credentials verified with Firebase Authentication
3. **Server Verification**: Server checks if user has admin privileges in Firestore
4. **Session Management**: Server sets secure httpOnly cookie
5. **API Protection**: All admin routes verify the session cookie

### Permission System

```typescript
// Roles (in order of permissions)
type AdminRole = 'super_admin' | 'admin' | 'editor' | 'moderator'

// Permission examples
'content.create'    // Can create content
'content.*'         // All content permissions  
'users.view'        // Can view users
'admin.create'      // Can create other admins
```

### Session Security

- ✅ **httpOnly cookies** - Cannot be accessed by JavaScript
- ✅ **Secure flag** - HTTPS only in production
- ✅ **SameSite protection** - CSRF protection
- ✅ **24-hour expiry** - Automatic session timeout
- ✅ **Server-side verification** - JWT validated on every request

## 🧪 Testing the New System

### 1. Verify Build Works
```bash
npm run build
```

### 2. Test Admin Login
1. Start development server: `npm run dev`
2. Go to `/admin/login`
3. Try logging in with your created admin user
4. Verify you can access admin dashboard

### 3. Verify API Protection
Try accessing admin APIs without authentication - should get 401/403 errors.

## 🚧 Migration Checklist

- [x] Remove hardcoded `ADMIN_CREDENTIALS`
- [x] Remove client-side admin localStorage checks
- [x] Implement Firebase Admin SDK
- [x] Create secure API routes
- [x] Add JWT token verification
- [x] Implement httpOnly cookie sessions
- [x] Update admin login flow
- [x] Test build and basic functionality
- [ ] Generate real Firebase service account
- [ ] Create first admin user
- [ ] Remove/secure setup endpoint
- [ ] Test in production environment

## 🔧 Troubleshooting

### "Firebase Admin SDK not initialized"
This is expected during build if using placeholder credentials. Replace with real service account credentials.

### "Authentication required" errors
- Verify Firebase service account credentials are valid
- Check that admin user exists in Firestore `admins` collection
- Ensure cookies are being sent with requests

### Permission denied errors
- Verify user has correct role in admin record
- Check permission system matches your needs
- Review Firebase Security Rules

## 🎯 Next Steps

After completing this setup, you should proceed with **Prompt 3** from the security fix plan to continue addressing other vulnerabilities.