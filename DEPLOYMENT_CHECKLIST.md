# UTOP-AI Deployment Checklist

## ✅ Environment Variables in Netlify
Make sure all Firebase environment variables are set:

### Firebase Client (Public)
- `NEXT_PUBLIC_FIREBASE_API_KEY` = your_firebase_api_key
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` = your_project.firebaseapp.com
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` = your_project_id
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` = your_project.appspot.com
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` = your_sender_id
- `NEXT_PUBLIC_FIREBASE_APP_ID` = your_app_id
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` = your_measurement_id (optional)

### Firebase Admin (Server-side)
- `FIREBASE_PROJECT_ID` = your_project_id
- `FIREBASE_CLIENT_EMAIL` = firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
- `FIREBASE_ADMIN_PRIVATE_KEY_BASE64` = your_base64_encoded_private_key

### Additional Services
- `RESEND_API_KEY` = your_resend_api_key (for email functionality)
- `ADMIN_EMAIL` = your_admin_email

All should be set for Production environment in Netlify.

## 🔧 Firebase Configuration Required

### 1. Google OAuth Setup
In Firebase Console → Authentication → Providers → Google:
- Enable Google sign-in provider
- Add your Netlify deployment URL to authorized domains:
  - `your-site-name.netlify.app`
  - Your custom domain (if using one)

### 2. Authorized Domains
In Firebase Console → Authentication → Settings → Authorized domains:
- Add your Netlify domain: `your-site-name.netlify.app`
- Add your custom domain if applicable
- Localhost should already be included for development

### 3. Firestore Security Rules
Ensure your Firestore security rules are properly configured:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Add your security rules here
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
    
    // Admin-only collections
    match /admins/{document} {
      allow read, write: if request.auth != null && request.auth.token.admin == true;
    }
  }
}
```

## 🚨 Pre-Deployment Checks

1. **Check Firebase connection** - Test in Firebase Console
2. **Verify Google OAuth** - Test login functionality locally
3. **Check admin access** - Ensure admin users can authenticate
4. **Test email functionality** - Verify RESEND integration works
5. **Check environment variables** - All required vars are set in Netlify

## 📋 Post-Deployment Verification

After deployment, verify these work:
- [ ] Homepage loads correctly
- [ ] User authentication (Google OAuth)
- [ ] Admin dashboard access
- [ ] Contact form sends emails
- [ ] Blog post creation/editing
- [ ] Text-to-speech functionality (if configured)

## 🔍 Troubleshooting Common Issues

- Firebase errors: Check your environment variables match Firebase console
- OAuth errors: Verify authorized domains include your deployment URL  
- Admin access issues: Check admin user is properly configured in Firestore
- Email not sending: Verify RESEND_API_KEY is correct and account is active

## 📝 Notes

- Environment variables are case-sensitive
- Make sure to restart deployment after changing environment variables
- Firebase Admin SDK requires proper service account configuration
- Check Netlify function logs for server-side errors