import type { NextConfig } from "next";
import { execSync } from "node:child_process";

function resolveCommitSha(): string {
  const envSha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_COMMIT_SHA;

  if (envSha && envSha.trim().length > 0) {
    return envSha.trim().slice(0, 7);
  }

  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

const nextConfig: NextConfig = {
  env: {
    GIT_COMMIT_SHA: resolveCommitSha(),
  },
};

export default nextConfig;
