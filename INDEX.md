# Cloud Gaming Mobile Client

> Low-latency cloud gaming client built with Expo Bare Workflow and UDP streaming

## 📖 Documentation Index

Welcome! This is a complete Expo Bare Workflow mobile application for cloud gaming. Choose the guide that matches your needs:

### 🚀 Quick Start

- **[QUICKSTART.md](./QUICKSTART.md)** - Get running in 5 minutes

### 📚 Complete Guides

- **[README.md](./README.md)** - Full documentation with installation, configuration, and troubleshooting
- **[SERVER_INTEGRATION.md](./SERVER_INTEGRATION.md)** - How to integrate your server
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical architecture and design
- **[PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)** - What was built and how to use it

### 🛠️ Quick Reference

#### Install and Run

```bash
cd mobile
npm install
npm run prebuild
npm run android  # or npm run ios
```

#### Project Structure

```
mobile/
├── src/
│   ├── components/      # UI components
│   ├── screens/         # Main screens
│   ├── services/        # Business logic
│   ├── types/           # TypeScript types
│   └── utils/           # Helpers
├── android/             # Native Android
├── ios/                 # Native iOS
└── docs...             # Documentation
```

## 🎯 Features

✅ **UDP Streaming** - Low-latency audio/video over UDP  
✅ **WebSocket Input** - Real-time command transmission  
✅ **GBA Controller** - Full virtual gamepad  
✅ **TypeScript** - Type-safe codebase  
✅ **Cross-Platform** - iOS and Android support  
✅ **Auto-Reconnect** - Network resilience  
✅ **Modular Design** - Easy to extend

## ⚠️ Important Notes

### Production Requirements

- **Audio Decoding**: Requires native Opus decoder implementation
- **Video Decoding**: Requires native H.264 decoder implementation
- **Current Status**: Placeholders are provided with detailed implementation notes

See [README.md](./README.md) for production implementation guides.

## 🔗 Quick Links

| Task                       | Guide                                            |
| -------------------------- | ------------------------------------------------ |
| First time setup           | [QUICKSTART.md](./QUICKSTART.md)                 |
| Detailed configuration     | [README.md](./README.md)                         |
| Server setup               | [SERVER_INTEGRATION.md](./SERVER_INTEGRATION.md) |
| Understanding architecture | [ARCHITECTURE.md](./ARCHITECTURE.md)             |
| What was built             | [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)       |

## 🆘 Need Help?

1. **Installation Issues**: Check [README.md](./README.md) → Troubleshooting
2. **Connection Problems**: Check [README.md](./README.md) → Connection Issues
3. **Server Integration**: Check [SERVER_INTEGRATION.md](./SERVER_INTEGRATION.md)
4. **Architecture Questions**: Check [ARCHITECTURE.md](./ARCHITECTURE.md)

## 📦 Technology Stack

- **Framework**: Expo Bare Workflow
- **Language**: TypeScript
- **Networking**: UDP (react-native-udp), WebSocket (socket.io-client)
- **Audio**: Expo AV
- **UI**: React Native

## 🚦 Getting Started

Choose your path:

### Path 1: Quick Start (Recommended for first-time users)

1. Read [QUICKSTART.md](./QUICKSTART.md)
2. Follow the 5-minute setup
3. Connect and test

### Path 2: Complete Setup (Recommended for production)

1. Read [README.md](./README.md) thoroughly
2. Set up server following [SERVER_INTEGRATION.md](./SERVER_INTEGRATION.md)
3. Implement native decoders
4. Deploy and test

### Path 3: Understanding First (Recommended for architects)

1. Read [ARCHITECTURE.md](./ARCHITECTURE.md)
2. Read [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)
3. Review code structure
4. Customize for your needs

## 📝 License

Part of the cloud gaming server project. Refer to main project license.

---

**Start here**: [QUICKSTART.md](./QUICKSTART.md) → Get running in 5 minutes!
