// Metro-Konfiguration: Standard von Expo plus Opus-Aufnahmen (.ogg) und Strichdaten (.hzs) als Asset.
const { join } = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('ogg', 'hzs');

// Auf iPhone und iPad blättert zwischen den Reitern eine eigene Ansicht (src/ui/scroll-pager.tsx, Issue #161).
const { resolveRequest } = config.resolver;
config.resolver.resolveRequest = (context, name, platform) =>
  platform === 'ios' && name === './Pager' && context.originModulePath.includes('react-native-tab-view')
    ? { type: 'sourceFile', filePath: join(__dirname, 'src/ui/scroll-pager.tsx') }
    : (resolveRequest ?? context.resolveRequest)(context, name, platform);

module.exports = config;
