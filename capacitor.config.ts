import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.0baddf63fb4d4dafa16375917a5da06a',
  appName: 'SecureVPN Pro',
  webDir: 'dist',
  server: {
    url: 'https://0baddf63-fb4d-4daf-a163-75917a5da06a.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#22222d',
      showSpinner: false
    }
  }
};

export default config;