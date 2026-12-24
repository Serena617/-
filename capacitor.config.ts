import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tutorarchive.app',
  appName: '学情档案',
  webDir: 'out',
  android: {
    allowMixedContent: true,
    backgroundColor: '#F6F7F9',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
