import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.telos.app',
  appName: 'Telos',
  webDir: 'www',
  plugins: {
    LocalNotifications: { iconColor: '#2F6B4F' },
  },
};

export default config;
