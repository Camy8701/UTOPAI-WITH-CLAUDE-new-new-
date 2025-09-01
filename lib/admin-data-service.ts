/**
 * A minimal data-service layer for the admin dashboard.
 * Swap the mocked data for real fetch/DB queries when needed.
 */

export interface UserStatsResponse {
  totalUsers: number
  activeUsers: number
  newUsersThisMonth: number
}

export interface ContentStatsResponse {
  totalPosts: number
  publishedPosts: number
  drafts: number
}

export async function fetchUserStats(): Promise<UserStatsResponse> {
  // Note: Mock data - admin features are disabled
  console.warn('Admin data service is using mock data')
  return {
    totalUsers: 0,
    activeUsers: 0,
    newUsersThisMonth: 0,
  }
}

export async function fetchContentStats(): Promise<ContentStatsResponse> {
  // Note: Mock data - admin features are disabled  
  console.warn('Admin data service is using mock data')
  return {
    totalPosts: 0,
    publishedPosts: 0,
    drafts: 0,
  }
}

export const adminDataService = {
  fetchUserStats,
  fetchContentStats,
}
