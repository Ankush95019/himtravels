// Monorepo-aware Metro config: this app lives under apps/ in the giricab
// turborepo, so watch the repo root and resolve node_modules from both
// the app folder and the root (Expo otherwise mistakes the repo root
// for the project root and fails transformer setup).
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);
config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

module.exports = config;
