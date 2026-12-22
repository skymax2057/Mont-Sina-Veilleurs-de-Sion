import type { NextConfig } from "next";

// Hôte public S3/CDN éventuel pour les médias distants (next/image).
const s3PublicUrl = process.env.S3_PUBLIC_URL;
const remotePatterns = [
  // Stores publics Vercel Blob (driver par défaut sur Vercel).
  { protocol: "https" as const, hostname: "*.public.blob.vercel-storage.com" },
  ...(s3PublicUrl
    ? [{ protocol: "https" as const, hostname: new URL(s3PublicUrl).hostname }]
    : []),
];

// CSP volontairement pragmatique : Next.js App Router et le script thème
// inline exigent 'unsafe-inline' pour les scripts. Elle bloque tout de
// même les sources externes non autorisées, les objets et le framing.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  images: { remotePatterns },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
