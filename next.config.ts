import type { NextConfig } from 'next';

// API 서버 주소(/v1 앞까지). rewrites는 next dev·next build가 시작할 때 읽는다.
const apiOrigin = (process.env.API_ORIGIN ?? 'http://localhost:8080').replace(
  /\/$/,
  '',
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 브라우저는 같은 주소의 /v1을 부르고 Next가 API로 넘긴다. 같은 출처라 CORS가 필요 없다.
  async rewrites() {
    return [{ source: '/v1/:path*', destination: `${apiOrigin}/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // 구글 로그인 버튼(GIS)이 출처를 확인할 수 있게 다른 사이트에는 출처만 보낸다(구글 권장 값, 브라우저 기본값)
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // 운영자 화면은 검색에 올리지 않는다
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default nextConfig;
