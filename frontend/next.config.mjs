/** @type {import('next').NextConfig} */
const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8000";

const nextConfig = {
  // Next.js 16 blocks HMR websockets from non-localhost hosts. Allow the
  // 127.0.0.1 origin used to open the UI, otherwise the page never hydrates.
  allowedDevOrigins: ["127.0.0.1"],

  experimental: {
    // /api/travel runs several LLM + MCP calls and can take minutes.
    // Next's rewrite proxy otherwise cuts it off at 30s and returns 500.
    proxyTimeout: 300_000,
  },

  // The browser talks to Next.js on port 3000; Next forwards /api/* to the
  // FastAPI server. This keeps the UI same-origin, so no CORS setup is needed.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
