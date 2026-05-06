import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  devIndicators: false,

  images: {
    remotePatterns: [
      // 开发阶段 Django 本地媒体
      { protocol: 'http', hostname: 'localhost', port: '8000' },
      // 生产阶段 R2 公开域名 (在环境变量里配置后加进来)
      // { protocol: 'https', hostname: 'cdn.yourdomain.com' },
    ],
    formats: ['image/avif', 'image/webp'],
  },

  // 自动转发 API 请求,本地开发省去 CORS 烦恼
  async rewrites() {
    return [
      {
        source: '/api/:path*/',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/:path*/`,
      },
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/:path*`,
      },
      {
        source: '/media/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/media/:path*`,
      },
    ];
  },

  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
};

export default nextConfig;
