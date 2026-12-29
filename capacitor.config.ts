import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.kutaselatan.game",
  appName: "Kuta Selatan 1:1",
  webDir: "dist",
  android: {
    allowMixedContent: false,
    backgroundColor: "#14244b",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
