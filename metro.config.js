// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add support for UDP sockets and native modules
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  dgram: require.resolve("react-native-udp"),
  net: require.resolve("react-native-tcp-socket"),
};

module.exports = config;
