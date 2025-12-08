# Server Integration Guide

This document explains how to integrate your existing cloud gaming server with the mobile client.

## Overview

The mobile client uses two communication channels:

1. **UDP Socket** (port 9001): For receiving audio and video packets
2. **WebSocket** (port 3000): For sending player input commands

## Server Setup Requirements

### 1. UDP Server for Audio/Video Streaming

Create a UDP server that sends audio and video packets to connected clients.

#### Node.js Example

```javascript
const dgram = require("dgram");
const server = dgram.createSocket("udp4");

const UDP_PORT = 9001;
const clients = new Map(); // Store connected clients

server.on("message", (msg, rinfo) => {
  // Handle incoming messages from clients
  if (msg[0] === 0xff && msg[1] === 0x01) {
    // Connection request
    console.log(`Client connected: ${rinfo.address}:${rinfo.port}`);
    clients.set(`${rinfo.address}:${rinfo.port}`, {
      address: rinfo.address,
      port: rinfo.port,
      lastSeen: Date.now(),
    });
  }
});

server.bind(UDP_PORT, () => {
  console.log(`UDP server listening on port ${UDP_PORT}`);
});

// Function to send audio packet to all clients
function sendAudioPacket(audioData, sampleRate, channels) {
  const sequenceNumber = getNextSequenceNumber();
  const timestamp = Date.now();

  // Build packet
  const packet = Buffer.alloc(12 + audioData.length);
  packet[0] = 0x01; // AUDIO packet type
  packet.writeUInt32LE(timestamp, 1);
  packet.writeUInt32LE(sequenceNumber, 5);
  packet.writeUInt16LE(sampleRate, 9);
  packet[11] = channels;
  audioData.copy(packet, 12);

  // Send to all connected clients
  clients.forEach((client) => {
    server.send(packet, client.port, client.address, (err) => {
      if (err) console.error("Send error:", err);
    });
  });
}

// Function to send video packet to all clients
function sendVideoPacket(videoData, width, height, isKeyFrame) {
  const sequenceNumber = getNextSequenceNumber();
  const timestamp = Date.now();

  // Build packet
  const packet = Buffer.alloc(14 + videoData.length);
  packet[0] = 0x02; // VIDEO packet type
  packet.writeUInt32LE(timestamp, 1);
  packet.writeUInt32LE(sequenceNumber, 5);
  packet.writeUInt16LE(width, 9);
  packet.writeUInt16LE(height, 11);
  packet[13] = isKeyFrame ? 0x01 : 0x00;
  videoData.copy(packet, 14);

  // Send to all connected clients
  clients.forEach((client) => {
    server.send(packet, client.port, client.address, (err) => {
      if (err) console.error("Send error:", err);
    });
  });
}

let sequenceCounter = 0;
function getNextSequenceNumber() {
  return sequenceCounter++;
}
```

### 2. WebSocket Server for Input Commands

Integrate with your existing WebSocket server to receive input commands.

#### Socket.IO Example (NestJS)

```typescript
// input.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from "@nestjs/websockets";
import { Socket } from "socket.io";

interface InputCommand {
  button: string;
  pressed: boolean;
  timestamp: number;
}

@WebSocketGateway({
  cors: {
    origin: "*",
  },
})
export class InputGateway {
  @SubscribeMessage("input")
  handleInput(
    @MessageBody() data: InputCommand,
    @ConnectedSocket() client: Socket
  ) {
    console.log("Input received:", data);

    // Forward to emulator
    this.processInputCommand(data);
  }

  @SubscribeMessage("input-batch")
  handleInputBatch(
    @MessageBody() commands: InputCommand[],
    @ConnectedSocket() client: Socket
  ) {
    commands.forEach((cmd) => this.processInputCommand(cmd));
  }

  @SubscribeMessage("subscribe")
  handleSubscribe(
    @MessageBody() data: { sessionId: string; channel: string },
    @ConnectedSocket() client: Socket
  ) {
    console.log("Client subscribed:", data);
    client.join(data.sessionId);
  }

  private processInputCommand(command: InputCommand) {
    // Map GBA button to emulator input
    const buttonMap = {
      A: 0,
      B: 1,
      START: 2,
      SELECT: 3,
      UP: 4,
      DOWN: 5,
      LEFT: 6,
      RIGHT: 7,
      L: 8,
      R: 9,
    };

    const buttonId = buttonMap[command.button];
    if (buttonId !== undefined) {
      // Send to emulator
      this.sendToEmulator(buttonId, command.pressed);
    }
  }

  private sendToEmulator(button: number, pressed: boolean) {
    // Your emulator integration code here
    console.log(`Button ${button} ${pressed ? "pressed" : "released"}`);
  }
}
```

### 3. Integration with Existing Server

Based on your current server structure (`server/src/emulator/`), you can integrate as follows:

#### Update EmulatorGateway

```typescript
// server/src/emulator/emulator.gateway.ts

import { WebSocketGateway, SubscribeMessage } from "@nestjs/websockets";
import { Socket } from "socket.io";

@WebSocketGateway({
  namespace: "/emulator",
  cors: { origin: "*" },
})
export class EmulatorGateway {
  private udpServer: any;
  private connectedClients = new Map<string, any>();

  constructor(private emulatorService: EmulatorService) {
    this.initUdpServer();
  }

  private initUdpServer() {
    const dgram = require("dgram");
    this.udpServer = dgram.createSocket("udp4");

    this.udpServer.on("message", (msg: Buffer, rinfo: any) => {
      if (msg[0] === 0xff && msg[1] === 0x01) {
        // Connection request from mobile client
        const clientId = `${rinfo.address}:${rinfo.port}`;
        this.connectedClients.set(clientId, {
          address: rinfo.address,
          port: rinfo.port,
          lastSeen: Date.now(),
        });
        console.log(`Mobile client connected via UDP: ${clientId}`);
      }
    });

    this.udpServer.bind(9001);
    console.log("UDP server for mobile clients started on port 9001");
  }

  @SubscribeMessage("input")
  handleMobileInput(client: Socket, data: any) {
    // Handle input from mobile client
    console.log("Mobile input:", data);

    // Forward to emulator service
    const sessionId = client.handshake.query.sessionId as string;
    this.emulatorService.handleInput(sessionId, data);
  }

  // Method to send audio/video packets to mobile clients
  sendToMobileClients(packet: Buffer) {
    this.connectedClients.forEach((client) => {
      this.udpServer.send(packet, client.port, client.address, (err: Error) => {
        if (err) {
          console.error("UDP send error:", err);
          // Remove disconnected client
          this.connectedClients.delete(`${client.address}:${client.port}`);
        }
      });
    });
  }

  // Hook this into your existing audio/video streaming
  onAudioFrame(audioData: Buffer, sampleRate: number, channels: number) {
    const packet = this.buildAudioPacket(audioData, sampleRate, channels);
    this.sendToMobileClients(packet);
  }

  onVideoFrame(
    videoData: Buffer,
    width: number,
    height: number,
    isKeyFrame: boolean
  ) {
    const packet = this.buildVideoPacket(videoData, width, height, isKeyFrame);
    this.sendToMobileClients(packet);
  }

  private sequenceNumber = 0;

  private buildAudioPacket(
    data: Buffer,
    sampleRate: number,
    channels: number
  ): Buffer {
    const packet = Buffer.alloc(12 + data.length);
    packet[0] = 0x01; // AUDIO
    packet.writeUInt32LE(Date.now(), 1);
    packet.writeUInt32LE(this.sequenceNumber++, 5);
    packet.writeUInt16LE(sampleRate, 9);
    packet[11] = channels;
    data.copy(packet, 12);
    return packet;
  }

  private buildVideoPacket(
    data: Buffer,
    width: number,
    height: number,
    isKeyFrame: boolean
  ): Buffer {
    const packet = Buffer.alloc(14 + data.length);
    packet[0] = 0x02; // VIDEO
    packet.writeUInt32LE(Date.now(), 1);
    packet.writeUInt32LE(this.sequenceNumber++, 5);
    packet.writeUInt16LE(width, 9);
    packet.writeUInt16LE(height, 11);
    packet[13] = isKeyFrame ? 0x01 : 0x00;
    data.copy(packet, 14);
    return packet;
  }
}
```

#### Update EmulatorService

```typescript
// server/src/emulator/emulator.service.ts

export class EmulatorService {
  handleInput(sessionId: string, inputCommand: any) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Map button to GBA input
    const buttonMap = {
      A: 0,
      B: 1,
      START: 2,
      SELECT: 3,
      UP: 4,
      DOWN: 5,
      LEFT: 6,
      RIGHT: 7,
      L: 8,
      R: 9,
    };

    const button = buttonMap[inputCommand.button];
    if (button !== undefined) {
      // Send to libretro core
      session.core.sendInput(button, inputCommand.pressed);
    }
  }
}
```

## Audio Encoding

Mobile client expects Opus-encoded audio. If your server outputs PCM:

```javascript
const OpusEncoder = require("node-opus");

const encoder = new OpusEncoder(48000, 2); // 48kHz, stereo

function encodePCM(pcmData) {
  // Encode PCM to Opus
  const opusData = encoder.encode(pcmData, 960); // 960 samples per frame @ 48kHz = 20ms
  return opusData;
}

// When you have audio data from emulator:
const pcmData = getAudioFromEmulator();
const opusData = encodePCM(pcmData);

// Send via UDP
gateway.onAudioFrame(opusData, 48000, 2);
```

## Video Encoding

Mobile client expects H.264-encoded video. If your server outputs raw frames:

```javascript
const ffmpeg = require("fluent-ffmpeg");

// Create H.264 encoder pipeline
const encoder = ffmpeg()
  .input("pipe:0") // Input from stdin
  .inputFormat("rawvideo")
  .inputOptions([
    "-pix_fmt rgb24",
    "-s 240x160", // GBA resolution
    "-r 60", // 60 FPS
  ])
  .outputOptions([
    "-c:v libx264",
    "-preset ultrafast",
    "-tune zerolatency",
    "-crf 23",
    "-g 30", // Keyframe every 30 frames (2x per second @ 60fps)
    "-bf 0", // No B-frames for lower latency
    "-f h264",
  ])
  .output("pipe:1"); // Output to stdout

encoder.on("data", (chunk) => {
  // Send encoded chunk via UDP
  gateway.onVideoFrame(chunk, 240, 160, isKeyFrame);
});

// Feed raw frames to encoder
function sendFrame(frameData) {
  encoder.stdin.write(frameData);
}
```

## Testing

### Test UDP Connection

```bash
# On server
nc -u -l 9001

# On mobile device (via adb shell or terminal)
echo "test" | nc -u SERVER_IP 9001
```

### Test WebSocket Connection

```bash
# Install wscat
npm install -g wscat

# Connect to server
wscat -c ws://SERVER_IP:3000

# Send input command
> {"button":"A","pressed":true,"timestamp":1234567890}
```

### Packet Inspector

Create a debug tool to inspect packets:

```javascript
// debug-packets.js
const dgram = require("dgram");

const client = dgram.createSocket("udp4");
client.bind(9001);

client.on("message", (msg, rinfo) => {
  console.log(
    `Received ${msg.length} bytes from ${rinfo.address}:${rinfo.port}`
  );
  console.log("Type:", msg[0]);
  console.log("Timestamp:", msg.readUInt32LE(1));
  console.log("Sequence:", msg.readUInt32LE(5));

  if (msg[0] === 0x01) {
    // Audio
    console.log("Sample Rate:", msg.readUInt16LE(9));
    console.log("Channels:", msg[11]);
    console.log("Data size:", msg.length - 12);
  } else if (msg[0] === 0x02) {
    // Video
    console.log("Width:", msg.readUInt16LE(9));
    console.log("Height:", msg.readUInt16LE(11));
    console.log("Key frame:", !!(msg[13] & 0x01));
    console.log("Data size:", msg.length - 14);
  }
  console.log("---");
});
```

## Performance Optimization

### UDP Packet Size

Keep UDP packets under 1400 bytes to avoid fragmentation:

```javascript
const MAX_PACKET_SIZE = 1400;

function sendLargeFrame(data, width, height, isKeyFrame) {
  const chunks = Math.ceil(data.length / (MAX_PACKET_SIZE - 20));

  for (let i = 0; i < chunks; i++) {
    const start = i * (MAX_PACKET_SIZE - 20);
    const end = Math.min(start + (MAX_PACKET_SIZE - 20), data.length);
    const chunk = data.slice(start, end);

    // Add chunk info to packet
    const packet = buildVideoPacketChunk(
      chunk,
      i,
      chunks,
      width,
      height,
      isKeyFrame
    );
    sendToMobileClients(packet);
  }
}
```

### Latency Reduction

1. **Use smallest possible buffer**: 1-3 packets
2. **Prioritize keyframes**: Send I-frames more frequently
3. **Skip frames if needed**: Drop frames under high latency
4. **Adaptive bitrate**: Reduce quality when network is poor

```javascript
const targetLatency = 50; // 50ms target

function adjustQuality(currentLatency) {
  if (currentLatency > targetLatency * 2) {
    // High latency - reduce quality
    videoEncoder.setBitrate(500000); // 500kbps
    videoEncoder.setFrameRate(30); // 30fps
  } else if (currentLatency < targetLatency) {
    // Low latency - increase quality
    videoEncoder.setBitrate(2000000); // 2Mbps
    videoEncoder.setFrameRate(60); // 60fps
  }
}
```

## Troubleshooting

### Mobile Client Not Receiving Packets

1. Check firewall: `sudo ufw allow 9001/udp`
2. Verify server is sending: Use Wireshark to capture UDP traffic
3. Check network: Ensure mobile device and server are on same network
4. Test with netcat: `echo "test" | nc -u SERVER_IP 9001`

### High Latency

1. Reduce buffer size on mobile client
2. Decrease video bitrate
3. Use faster encoding preset
4. Enable hardware acceleration
5. Reduce frame rate

### Packet Loss

1. Implement Forward Error Correction (FEC)
2. Add packet retransmission for critical data
3. Use redundant encoding
4. Switch to TCP for control channel

---

**Next Steps**: After setting up the server, test the connection with the mobile app using the instructions in the main README.md.
