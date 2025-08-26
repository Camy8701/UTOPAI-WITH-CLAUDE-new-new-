/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    domains: [
      'firebasestorage.googleapis.com',
      'storage.googleapis.com',
      'utopaiblog-1af85.appspot.com',
      'utopaiblog-1af85.firebasestorage.app'
    ],
  },
}

export default nextConfig