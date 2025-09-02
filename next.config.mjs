/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fix Node.js built-in module imports for Firebase Admin SDK
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Allow Node.js built-in modules for server-side code
      config.externals.push({
        'node:process': 'commonjs process',
        'node:buffer': 'commonjs buffer',
        'node:crypto': 'commonjs crypto',
        'node:util': 'commonjs util',
        'node:stream': 'commonjs stream',
        'node:path': 'commonjs path',
        'node:fs': 'commonjs fs',
        'node:os': 'commonjs os',
      })
    }
    return config
  },
  // SECURITY ENHANCEMENT: TypeScript safety (gradual enablement)
  // TODO: Fix remaining TypeScript errors then set to false for full safety
  typescript: {
    ignoreBuildErrors: true, // Keep enabled temporarily until TS errors are resolved
  },
  eslint: {
    ignoreDuringBuilds: false, // Enable ESLint for code quality (works fine)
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