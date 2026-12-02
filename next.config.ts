import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },
  async rewrites() {
    const backendUrl = process.env.OPENPAY_API_URL?.trim();
    if (!backendUrl && process.env.NODE_ENV === "production") return [];

    const backend = new URL(backendUrl || "http://localhost:3000");
    if (
      !["http:", "https:"].includes(backend.protocol) ||
      backend.href !== `${backend.origin}/`
    ) {
      throw new Error("OPENPAY_API_URL must be an HTTP(S) origin.");
    }

    return ["login", "register"].map((action) => ({
      source: `/api/v1/auth/${action}`,
      destination: `${backend.origin}/v1/auth/${action}`,
    }));
  },
};

export default nextConfig;
