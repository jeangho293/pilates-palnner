import type { NextConfig } from "next";

/** core-api 주소. 서버 컴포넌트의 공개 데이터 조회와 /api 프록시가 함께 쓴다 */
const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 브라우저는 같은 주소(/api, /uploads)로 부르고 Next가 core-api로 넘긴다 — CORS 없이, 토큰은 헤더로.
  rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_ORIGIN}/:path*` },
      { source: "/uploads/:path*", destination: `${API_ORIGIN}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
