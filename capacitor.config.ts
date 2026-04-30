import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.data4moz.xitiki',
  appName: 'Xitiki',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
