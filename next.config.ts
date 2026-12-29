import type { NextConfig } from "next";

const isPages = process.env.GITHUB_PAGES === "true";
const basePath = isPages ? "/zaban" : "";

const nextConfig: NextConfig = {
  ...(isPages ? { output: "export", basePath, assetPrefix: basePath } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_PAGES: String(isPages) },
};

export default nextConfig;