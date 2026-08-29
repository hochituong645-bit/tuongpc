import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cho phép ảnh từ domain bên ngoài
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '*.cloudinary.com' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'anphat.com.vn' },
      { protocol: 'https', hostname: 'hanoicomputercdn.com' },
      { protocol: 'https', hostname: 'www.phongvu.vn' },
      { protocol: 'https', hostname: 'gearvn.com' },
      { protocol: 'https', hostname: 'phucanhcdn.com' },
    ],
  },
  async rewrites() {
    const apiUrl = process.env.API_URL || 'http://localhost:5000/api';
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/:path*`,
      },
    ];
  },
  // Headers bảo mật
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
        ],
      },
    ];
  },
};

export default nextConfig;
