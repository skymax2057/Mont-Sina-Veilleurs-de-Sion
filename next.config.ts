import type { NextConfig } from "next";

// Hôte public S3/CDN éventuel pour les médias distants (next/image).
const s3PublicUrl = process.env.S3_PUBLIC_URL;
const remotePatterns = s3PublicUrl
  ? [{ protocol: "https" as const, hostname: new URL(s3PublicUrl).hostname }]
  : [];

const nextConfig: NextConfig = {
  images: { remotePatterns },
};

export default nextConfig;
