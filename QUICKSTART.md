# Quick Start Guide

Get the mobile app running in 5 minutes!

## Prerequisites

✅ Node.js v20.19.3+ installed  
✅ Android Studio (for Android) or Xcode (for iOS)  
✅ Physical device or emulator ready  
✅ Server running and accessible

## Step 1: Install Dependencies

```bash
cd mobile
npm install
```

## Step 2: Configure Server

Edit `src/screens/GameStreamingScreen.tsx`:

```typescript
const SERVER_CONFIG = {
  serverAddress: "192.168.1.100", // ← YOUR SERVER IP
  udpPort: 9001,
  wsUrl: "http://192.168.1.100:3000", // ← YOUR SERVER URL
  sessionId: "demo-session-123",
};
```

## Step 3: Generate Native Projects

```bash
npm run prebuild
```

This takes 1-2 minutes and only needs to be done once (or when dependencies change).

## Step 4: Run the App

### Android

```bash
# Make sure device is connected or emulator is running
npm run android
```

### iOS (macOS only)

```bash
npm run ios
```

## Step 5: Connect and Play

1. App launches automatically
2. Tap "Connect to Server"
3. Wait for connection (status turns green)
4. Use on-screen controller to play!

## Common Issues

### "Cannot connect to server"

**Fix**: Check server IP address and ensure both devices are on same network.

```bash
# Find your server IP
ip addr show  # Linux
ipconfig      # Windows
ifconfig      # macOS
```

### "Build failed"

**Fix**: Clean and rebuild:

```bash
# Android
cd android
./gradlew clean
cd ..
npm run android

# iOS
cd ios
pod install
cd ..
npm run ios
```

### "No data received"

**Fix**: Check firewall:

```bash
# Linux
sudo ufw allow 9001/udp
sudo ufw allow 3000/tcp

# macOS
# System Preferences → Security & Privacy → Firewall Options
# Allow incoming connections for your app
```

## Architecture Overview

```
Mobile App                     Server
┌─────────────┐               ┌─────────────┐
│             │   UDP 9001    │             │
│ UDP Client  │◄──────────────│ UDP Server  │
│             │  Audio/Video  │             │
└─────────────┘               └─────────────┘
       │                             │
       │                             │
┌─────────────┐               ┌─────────────┐
│             │   WS 3000     │             │
│ Input Ctrl  │──────────────►│ WS Server   │
│             │   Commands    │             │
└─────────────┘               └─────────────┘
```

## Next Steps

- **Configure server**: See [SERVER_INTEGRATION.md](./SERVER_INTEGRATION.md)
- **Customize UI**: Edit components in `src/components/`
- **Add features**: See [README.md](./README.md) for advanced topics

## Need Help?

Check the main [README.md](./README.md) for detailed troubleshooting.

---

**Note**: Audio and video decoding are placeholders. See production notes in README.md for implementing native decoders.
