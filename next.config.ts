import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Externalize native BLE modules - they run server-side only
  serverExternalPackages: [
    "@abandonware/noble",
    "@abandonware/bluetooth-hci-socket",
  ],
};

export default nextConfig;
