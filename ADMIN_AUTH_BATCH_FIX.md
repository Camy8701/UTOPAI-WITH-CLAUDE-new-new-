# Admin Authentication Batch Fix

## Files to Fix:
- /app/admin/posts/page.tsx
- /app/admin/users/page.tsx  
- /app/admin/comments/page.tsx
- /app/admin/settings/page.tsx
- /app/admin/media/page.tsx

## Pattern to Replace in Each File:

### 1. Add imports after existing imports:
```typescript
import AdminRouteGuard from '@/components/admin-route-guard'
import { useAdminAuth } from '@/hooks/use-admin-auth'
```

### 2. Replace in component function:
Replace:
```typescript
const [isAuthorized, setIsAuthorized] = useState(false)
const [isLoading, setIsLoading] = useState(true)
```
With:
```typescript
const { user } = useAdminAuth()
```

### 3. Remove localStorage authentication useEffect:
Remove:
```typescript
useEffect(() => {
  // Check if user is admin
  if (typeof window !== "undefined") {
    const isAdmin = localStorage.getItem("isAdminLoggedIn") === "true"
    const adminEmail = localStorage.getItem("adminEmail")

    if (!isAdmin || adminEmail !== "utopaiblog@gmail.com") {
      router.push("/admin/login")
      return
    }

    setIsAuthorized(true)
  }
  setIsLoading(false)
}, [router])
```

### 4. Update data loading useEffect:
Replace:
```typescript
if (isAuthorized) {
```
With:
```typescript
if (user) {
```

### 5. Remove loading/authorization checks:
Remove entire blocks like:
```typescript
if (isLoading) {
  return (...loading screen...)
}

if (!isAuthorized) {
  return (...access denied...)
}
```

### 6. Wrap return with AdminRouteGuard:
Replace:
```typescript
return (
  <div className="min-h-screen...">
```
With:
```typescript
return (
  <AdminRouteGuard>
    <div className="min-h-screen...">
```

### 7. Close AdminRouteGuard before final closing:
Add `</AdminRouteGuard>` before final `)`

This approach ensures consistent, secure authentication across all admin pages.