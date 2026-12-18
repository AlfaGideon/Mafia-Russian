import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.alfagideon.mafiadarkstreets',
  appName: 'Мафия: Тёмные улицы',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
