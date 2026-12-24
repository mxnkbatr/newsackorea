import type { NextConfig } from 'next'

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL

const config: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: supabase ? [new URL(`${supabase}/storage/v1/object/public/media/**`)] : [],
    localPatterns: [{ pathname: '/local-media/**', search: '' }],
    // Story photos never change under the same address
    minimumCacheTTL: 60 * 60 * 24 * 30,
    qualities: [65],
    formats: ['image/avif', 'image/webp'],
  },
  // Fonts and logo the poster maker reads from disk
  outputFileTracingIncludes: { '/api/robot': ['./assets/**'], '/admin/posts': ['./assets/**'] },
  // Photos are shrunk in the browser first; Vercel refuses bodies over 4.5 MB
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
    { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
  ],
}

export default config
