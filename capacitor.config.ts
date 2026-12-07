import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thequintilum.game',
  appName: 'The Quintilum',
  webDir: 'dist',
  android: {
    backgroundColor: '#050709',
    allowMixedContent: false,
    webContentsDebuggingEnabled: true,
  },
};

export default config;
