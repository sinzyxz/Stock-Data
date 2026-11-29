import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the local LAN address used to open the dev preview from another device.
  allowedDevOrigins: ["192.168.1.129"],
};

export default nextConfig;
