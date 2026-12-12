/** Tiền tố `/api/...` do unified API (`services/api`) — không gồm route nội bộ Next như `/api/chat`. */
const path = require('path');
const ENV = require('../shared/envNames');

const UNIFIED_API_ROUTE_SEGMENTS = [
  'courses',
  'tutorials',
  'learning-path',
  'concepts',
  'showcase-entities',
  'showcase-catalog',
  'showcase-orbits',
  'explore',
  'gems',
  'showcase',
  'earth-history',
  'planet-narratives',
  'fossils',
  'phyla',
  'payments',
  'promotions',
  'notifications',
  'forums',
  'posts',
  'comments',
  'news',
  'admin',
  'agent',
  'learning-state',
  'community',
  'messages',
  'users',
  'onboarding',
];

function trimEndSlash(s) {
  return String(s || '').trim().replace(/\/$/, '');
}

function readEnv(name) {
  return trimEndSlash(process.env[name] || '');
}

function resolveMediaOrigin() {
  return (
    readEnv(ENV.MEDIA_SERVICE_URL) ||
    readEnv(ENV.NEXT_PUBLIC_API_BASE_URL) ||
    readEnv(ENV.API_PROXY_TARGET)
  );
}

function resolveApiProxyOrigin() {
  return readEnv(ENV.API_PROXY_TARGET) || readEnv(ENV.NEXT_PUBLIC_API_BASE_URL);
}

/** @type {import('next').NextConfig} */
const nextConfig = {

  reactStrictMode: true,
  // Cho phép build production song song với `next dev` (đo bundle): NEXT_DIST_DIR=.next-prod
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['@galaxies/contracts', 'three'],

  async redirects() {
    return [
      { source: '/studio/tutorial', destination: '/studio/learning-path', permanent: false },
      { source: '/studio/tutorial/new', destination: '/studio/learning-path', permanent: false },
      { source: '/studio/tutorial/:slug', destination: '/studio/learning-path', permanent: false },
    ];
  },

  async rewrites() {
    const mediaUrl = resolveMediaOrigin();
    const mediaRule = mediaUrl
      ? { source: '/media/:path*', destination: `${mediaUrl}/:path*` }
      : null;

    if (process.env.NODE_ENV !== 'development') {
      return mediaRule ? [mediaRule] : [];
    }

    const apiOrigin = resolveApiProxyOrigin();
    if (!apiOrigin) {
      return mediaRule ? [mediaRule] : [];
    }

    const apiRules = UNIFIED_API_ROUTE_SEGMENTS.flatMap((segment) => [
      {
        source: `/api/${segment}/:path*`,
        destination: `${apiOrigin}/api/${segment}/:path*`,
      },
      {
        source: `/api/${segment}`,
        destination: `${apiOrigin}/api/${segment}`,
      },
    ]);
    const wsRules = [
      { source: '/ws/:path*', destination: `${apiOrigin}/ws/:path*` },
    ];
    const authRules = [
      { source: '/auth/:path*', destination: `${apiOrigin}/auth/:path*` },
      { source: '/auth', destination: `${apiOrigin}/auth` },
      { source: '/upload/:path*', destination: `${apiOrigin}/upload/:path*` },
      { source: '/upload/avatar', destination: `${apiOrigin}/upload/avatar` },
      { source: '/upload', destination: `${apiOrigin}/upload` },
      { source: '/files/:path*', destination: `${apiOrigin}/files/:path*` },
      { source: '/files', destination: `${apiOrigin}/files` },
    ];
    return mediaRule
      ? [mediaRule, ...wsRules, ...apiRules, ...authRules]
      : [...wsRules, ...apiRules, ...authRules];
  },

  async headers() {
    const mediaOrigin = resolveMediaOrigin();
    const apiOrigin = resolveApiProxyOrigin();
    const connectSrc = ["'self'", 'https:', 'wss:', 'blob:'];
    if (mediaOrigin) connectSrc.push(mediaOrigin);
    if (apiOrigin) connectSrc.push(apiOrigin);
    // Neon Auth (Managed Better Auth): browser gọi thẳng Auth URL (fetch, credentials: include).
    // Google OAuth đi bằng điều hướng toàn trang (hoặc popup khi chạy trong iframe) — không cần frame-src.
    const neonAuthUrl = readEnv('NEXT_PUBLIC_NEON_AUTH_URL');
    if (/^https:\/\//i.test(neonAuthUrl)) {
      try {
        connectSrc.push(new URL(neonAuthUrl).origin);
      } catch {
        /* URL sai — bỏ qua, connect-src đã có https: */
      }
    }
    const imgSrc = ["'self'", 'data:', 'blob:', 'https:'];
    const frameSrc = [
      "'self'",
      // YouTube embed (lesson video + VideoWithTranscriptPanel)
      'https://www.youtube.com',
      'https://www.youtube-nocookie.com',
    ];
    const scriptSrc = [
      "'self'",
      "'unsafe-eval'",
      "'unsafe-inline'",
      'https://www.youtube.com',
      'https://s.ytimg.com',
    ];
    // Live2D Cubism core nằm trên CDN media. Chỉ mở đúng thư mục script này — không mở cả bucket
    // (bucket có file người dùng upload).
    const mediaCdn = String(readEnv(ENV.NEXT_PUBLIC_MEDIA_CDN) || '').trim().replace(/\/$/, '');
    if (/^https:\/\//i.test(mediaCdn)) scriptSrc.push(`${mediaCdn}/live2d/scripts/`);
    const csp = [
      "default-src 'self'",
      `script-src ${scriptSrc.join(' ')}`,
      // Draco/KTX2 loader (three.js) chạy decoder trong Web Worker tạo từ blob: — thiếu dòng này GLB nén Draco không giải mã được.
      "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline' https:",
      `img-src ${imgSrc.join(' ')}`,
      `connect-src ${connectSrc.join(' ')}`,
      "font-src 'self' data: https:",
      // Uploaded / CDN video (mp4, webm) — default-src 'self' alone blocks S3 URLs on Render
      "media-src 'self' blob: https:",
      "object-src 'none'",
      `frame-src ${frameSrc.join(' ')}`,
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: csp },
        ],
      },
    ];
  },

  images: {
    // CDN đã phục vụ file tĩnh; bỏ qua /_next/image trên Render (tránh 502 khi fetch S3).
    unoptimized: Boolean(readEnv(ENV.NEXT_PUBLIC_MEDIA_CDN)),
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: '**.cloudfront.net', pathname: '/**' },
      { protocol: 'https', hostname: '**.onrender.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
    ],
  },

  webpack: (config, { dev, isServer }) => {
    // file:../packages/contracts — webpack resolve zod từ client/node_modules
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      zod: require.resolve('zod'),
    };
    config.resolve.modules = [
      path.resolve(__dirname, 'node_modules'),
      ...(config.resolve.modules || ['node_modules']),
    ];

    if (dev && !isServer && process.env.WATCHPACK_POLLING === '1') {
      config.watchOptions = {
        ...config.watchOptions,
        poll: 1000,
        aggregateTimeout: 300,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
