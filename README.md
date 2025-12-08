# Cloud Gaming Mobile Client - Expo Bare Workflow

A low-latency cloud gaming mobile client built with Expo Bare Workflow, featuring UDP streaming for audio/video and WebSocket for player input commands.

## 🎮 Features

- **UDP Streaming**: Low-latency audio/video streaming using UDP sockets
- **WebSocket Input**: Real-time input command transmission via WebSocket
- **GBA Controller**: Virtual gamepad with full GBA button layout
- **Minimal Buffering**: Optimized for 10-30ms audio latency
- **Cross-Platform**: Supports both iOS and Android
- **TypeScript**: Full type safety and IntelliSense support

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v20.19.3 or later (preferably v20.19.4+)
- **npm**: v11+ or **yarn**: v1.22+
- **Expo CLI**: Install globally with `npm install -g expo-cli`
- **Android Studio**: For Android development (with Android SDK)
- **Xcode**: For iOS development (macOS only, with CocoaPods)
- **Java JDK**: v17 or later (for Android)

## 🚀 Installation

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Configure Server Connection

Edit `src/screens/GameStreamingScreen.tsx` and update the server configuration:

```typescript
const SERVER_CONFIG = {
  serverAddress: "192.168.1.100", // Replace with your server IP
  udpPort: 9001, // UDP port for audio/video
  wsUrl: "http://192.168.1.100:3000", // WebSocket URL for input
  sessionId: "demo-session-123",
};
```

### 3. Prebuild Native Projects

Generate native Android and iOS projects:

```bash
# Generate both platforms
npm run prebuild

# Or generate specific platform
npm run prebuild:android
npm run prebuild:ios
```

This will:

- Generate native project files in `android/` and `ios/` directories
- Link native modules (react-native-udp, react-native-tcp-socket, etc.)
- Apply native configurations from app.json

## 📱 Running the App

### Android

#### Option 1: Using Physical Device

1. Enable USB debugging on your Android device
2. Connect device via USB
3. Run:

```bash
npm run android
```

#### Option 2: Using Android Emulator

1. Start Android emulator from Android Studio
2. Run:

```bash
npm run android
```

### iOS (macOS only)

#### Option 1: Using Physical Device

1. Connect your iPhone/iPad via USB
2. Open `ios/mobile.xcworkspace` in Xcode
3. Select your device as target
4. Build and run from Xcode, or:

```bash
npm run ios
```

#### Option 2: Using iOS Simulator

```bash
npm run ios
```

## 🔧 Configuration

### Network Permissions

#### Android

Permissions are configured in `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE"/>
<uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE"/>
```

#### iOS

Permissions are configured in `app.json` and applied via `expo-build-properties`:

```json
"ios": {
  "infoPlist": {
    "NSLocalNetworkUsageDescription": "This app requires local network access...",
    "NSBonjourServices": ["_http._tcp"],
    "UIBackgroundModes": ["audio"]
  }
}
```

### UDP Port Configuration

The default UDP port is **9001**. To change:

1. Update `SERVER_CONFIG.udpPort` in `src/screens/GameStreamingScreen.tsx`
2. Ensure your server is listening on the same port

### WebSocket Configuration

The default WebSocket URL is `http://192.168.1.100:3000`. Update to match your server.

## 📦 Project Structure

```
mobile/
├── android/                 # Native Android project (generated)
├── ios/                     # Native iOS project (generated)
├── src/
│   ├── components/
│   │   ├── GBAController.tsx    # Virtual gamepad UI
│   │   └── VideoRenderer.tsx    # Video display component
│   ├── screens/
│   │   └── GameStreamingScreen.tsx  # Main game screen
│   ├── services/
│   │   ├── UDPClient.ts         # UDP socket client
│   │   ├── AudioPlayer.ts       # Audio playback service
│   │   └── InputController.ts   # Input command sender
│   ├── types/
│   │   └── streaming.types.ts   # TypeScript definitions
│   └── utils/
├── App.tsx                  # App entry point
├── app.json                 # Expo configuration
├── metro.config.js          # Metro bundler config
├── tsconfig.json            # TypeScript config
└── package.json
```

## 🎯 Usage

### 1. Start the Server

Ensure your cloud gaming server is running and accessible on the network.

### 2. Launch the Mobile App

```bash
npm run android  # or npm run ios
```

### 3. Connect to Server

1. The app will display the current server configuration
2. Tap "Connect to Server" button
3. Wait for connection to establish
4. Once connected, you'll see the video stream and controller

### 4. Play!

Use the on-screen GBA controller to send input commands:

- **D-Pad**: Directional controls (Up, Down, Left, Right)
- **A/B Buttons**: Action buttons
- **Start/Select**: Menu controls
- **L/R**: Shoulder buttons

## 🔍 Troubleshooting

### Connection Issues

**Problem**: Cannot connect to server

**Solutions**:

1. Verify server is running and accessible
2. Check firewall settings (allow UDP port 9001)
3. Ensure device and server are on the same network
4. Try using server's IP address instead of hostname
5. Check server logs for connection attempts

### Android Specific

**Problem**: "CLEARTEXT communication not permitted"

**Solution**: The app is configured to allow cleartext traffic via `expo-build-properties`. If issues persist, add to `AndroidManifest.xml`:

```xml
<application android:usesCleartextTraffic="true">
```

**Problem**: Build fails with "SDK not found"

**Solution**:

1. Install Android SDK via Android Studio
2. Set `ANDROID_HOME` environment variable
3. Add SDK tools to PATH

### iOS Specific

**Problem**: "Local network permission denied"

**Solution**:

1. Go to iOS Settings → Privacy → Local Network
2. Enable permission for the app

**Problem**: CocoaPods installation fails

**Solution**:

```bash
cd ios
pod install --repo-update
cd ..
```

### UDP Socket Issues

**Problem**: No data received from server

**Solutions**:

1. Verify UDP port is open (use `netcat` or `telnet`)
2. Check if router/firewall blocks UDP
3. Try using TCP instead (modify UDPClient.ts)
4. Enable verbose logging in UDPClient.ts

### Video/Audio Not Working

**Current Status**: Video and audio require native decoder implementation.

**Placeholder Implementation**: The current implementation logs packets but doesn't decode/render them.

**To Implement**:

1. **Audio**: Integrate native Opus decoder (see AudioPlayer.ts comments)
2. **Video**: Integrate hardware H.264 decoder (see VideoRenderer.tsx comments)

## 🚧 Production Considerations

### Audio Decoding

The current audio player is a **placeholder**. For production:

1. **Install native Opus decoder**:

   ```bash
   # Option A: Use existing library (if available)
   npm install react-native-opus

   # Option B: Create custom native module with libopus
   ```

2. **Implement PCM playback**:

   - iOS: Use AudioQueue or AVAudioEngine
   - Android: Use AudioTrack with MODE_STREAM

3. **Example integration**:

   ```typescript
   import OpusDecoder from "react-native-opus";

   const pcm = await OpusDecoder.decode(packet.data, packet.sampleRate);
   await AudioPlayer.playPCM(pcm);
   ```

### Video Decoding

The current video renderer is a **placeholder**. For production:

1. **Use hardware acceleration**:

   - iOS: VideoToolbox for H.264
   - Android: MediaCodec for H.264/VP8

2. **Recommended libraries**:

   - `react-native-webrtc`: Built-in H.264 support
   - Custom native module: Best performance
   - `react-native-video`: With custom source

3. **Example implementation**:

   ```typescript
   import { RTCView } from "react-native-webrtc";

   <RTCView streamURL={videoStreamUrl} style={{ width, height }} />;
   ```

### Network Optimization

1. **Adaptive Bitrate**: Adjust quality based on network conditions
2. **Jitter Buffer**: Implement packet reordering and loss concealment
3. **Forward Error Correction (FEC)**: Add redundancy for packet loss
4. **Connection Fallback**: Use TCP if UDP is blocked

## 🛠️ Development

### Running in Development Mode

```bash
# Start Expo dev server
npm start

# In another terminal
npm run android  # or npm run ios
```

### TypeScript Type Checking

```bash
npx tsc --noEmit
```

### Debugging

#### React Native Debugger

1. Install React Native Debugger
2. Start app in development mode
3. Shake device → "Debug" → "Debug with Chrome"

#### Network Debugging

Add to UDPClient.ts and InputController.ts:

```typescript
console.log("[DEBUG] Packet:", packet);
```

### Hot Reload

Expo supports fast refresh. Changes to `.tsx` files will auto-reload.

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native UDP](https://github.com/tradle/react-native-udp)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)
- [Expo Bare Workflow](https://docs.expo.dev/bare/overview/)

## 🤝 Server Integration

### Server Requirements

Your server should:

1. **UDP Server** (port 9001):

   - Accept UDP connections
   - Send audio packets (Opus encoded)
   - Send video packets (H.264/VP8 encoded)
   - Handle heartbeat packets

2. **WebSocket Server** (port 3000):
   - Accept Socket.IO connections
   - Handle 'input' events for GBA commands
   - Handle 'subscribe' events for session management

### Packet Format

#### Audio Packet (UDP)

```
[0] = 0x01 (AUDIO)
[1-4] = timestamp (uint32)
[5-8] = sequence number (uint32)
[9-10] = sample rate (uint16)
[11] = channels (uint8)
[12+] = opus data
```

#### Video Packet (UDP)

```
[0] = 0x02 (VIDEO)
[1-4] = timestamp (uint32)
[5-8] = sequence number (uint32)
[9-10] = width (uint16)
[11-12] = height (uint16)
[13] = flags (bit 0 = isKeyFrame)
[14+] = video data
```

#### Input Command (WebSocket)

```json
{
  "button": "A" | "B" | "START" | "SELECT" | "UP" | "DOWN" | "LEFT" | "RIGHT" | "L" | "R",
  "pressed": true | false,
  "timestamp": 1234567890
}
```

## 📄 License

This project is part of the cloud gaming server project. Refer to the main project license.

## 🐛 Known Issues

1. **Audio decoding not implemented**: Requires native Opus decoder
2. **Video rendering not implemented**: Requires native H.264 decoder
3. **iOS Simulator limitations**: UDP may not work properly in simulator
4. **Background audio**: Requires additional iOS configuration

## 🔮 Future Improvements

- [ ] Implement native Opus audio decoder
- [ ] Implement hardware H.264 video decoder
- [ ] Add adaptive bitrate streaming
- [ ] Implement jitter buffer for packet reordering
- [ ] Add network statistics overlay
- [ ] Support multiple controller layouts
- [ ] Add haptic feedback for button presses
- [ ] Implement screen recording feature
- [ ] Add settings screen for configuration
- [ ] Support WebRTC as alternative transport

---

**Note**: This is an Expo Bare Workflow project. You have full control over native code and can add custom native modules as needed. The video and audio decoding features are placeholders that require native implementation for production use.
