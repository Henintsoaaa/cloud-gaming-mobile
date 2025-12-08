/**
 * Type definitions for cloud gaming streaming protocol
 */

// Packet types for UDP communication
export enum PacketType {
  AUDIO = 0x01,
  VIDEO = 0x02,
  SYNC = 0x03,
  HEARTBEAT = 0x04,
}

// Audio packet structure
export interface AudioPacket {
  type: PacketType.AUDIO;
  timestamp: number;
  sequenceNumber: number;
  data: Uint8Array; // Opus-encoded audio data
  sampleRate: number;
  channels: number;
}

// Video packet structure
export interface VideoPacket {
  type: PacketType.VIDEO;
  timestamp: number;
  sequenceNumber: number;
  data: Uint8Array; // H.264/VP8 encoded video frame
  width: number;
  height: number;
  isKeyFrame: boolean;
}

// Sync packet for time synchronization
export interface SyncPacket {
  type: PacketType.SYNC;
  serverTimestamp: number;
  clientTimestamp: number;
}

// Input commands for GBA emulator
export enum GBAButton {
  A = "A",
  B = "B",
  START = "START",
  SELECT = "SELECT",
  UP = "UP",
  DOWN = "DOWN",
  LEFT = "LEFT",
  RIGHT = "RIGHT",
  L = "L",
  R = "R",
}

export interface InputCommand {
  button: GBAButton;
  pressed: boolean; // true = pressed, false = released
  timestamp: number;
}

// Session configuration
export interface StreamingSession {
  sessionId: string;
  serverAddress: string;
  udpPort: number;
  wsPort: number;
  romId: string;
}

// Connection status
export enum ConnectionStatus {
  DISCONNECTED = "DISCONNECTED",
  CONNECTING = "CONNECTING",
  CONNECTED = "CONNECTED",
  ERROR = "ERROR",
}

// Streaming statistics
export interface StreamingStats {
  latency: number; // in milliseconds
  packetsReceived: number;
  packetsLost: number;
  fps: number;
  bitrate: number; // in kbps
}
