// Metro-Konfiguration: Standard von Expo plus Opus-Aufnahmen (.ogg) und Strichdaten (.hzs) als Asset.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('ogg', 'hzs');

module.exports = config;
