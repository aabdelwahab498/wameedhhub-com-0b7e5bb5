import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.aa86f8d344c344d2b1fef61ebc88b313',
  appName: 'FunnelForge',
  webDir: 'dist',
  server: {
    url: 'https://aa86f8d3-44c3-44d2-b1fe-f61ebc88b313.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
  ios: {
    contentInset: 'always',
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
