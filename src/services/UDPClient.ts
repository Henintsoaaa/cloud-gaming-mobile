/**
 * UDP Client Service
 * Manages UDP socket connection for receiving audio/video packets
 * Provides low-latency real-time streaming for cloud gaming
 */

import dgram from "react-native-udp";
import { EventEmitter } from "events";
import {
  PacketType,
  AudioPacket,
  VideoPacket,
  SyncPacket,
  ConnectionStatus,
} from "../types/streaming.types";

export interface UDPClientConfig {
  serverAddress: string;
  port: number;
  reconnectAttempts?: number;
  reconnectDelay?: number;
}

export class UDPClient extends EventEmitter {
  private socket: any = null;
  private config: UDPClientConfig;
  private status: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  private reconnectTimer: any = null;
  private reconnectCount = 0;
  private sequenceNumber = 0;
  private expectedSequenceNumber = 0;
  private packetsReceived = 0;
  private packetsLost = 0;

  constructor(config: UDPClientConfig) {
    super();
    this.config = {
      reconnectAttempts: 5,
      reconnectDelay: 2000,
      ...config,
    };
  }

  /**
   * Connect to the UDP server
   */
  async connect(): Promise<void> {
    try {
      this.status = ConnectionStatus.CONNECTING;
      this.emit("status", this.status);

      // Create UDP socket
      this.socket = dgram.createSocket({
        type: "udp4",
        reusePort: true,
      });

      // Set up event listeners
      this.setupSocketListeners();

      // Bind to any available port
      await new Promise<void>((resolve, reject) => {
        this.socket.bind(0, (err: Error) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      // Send initial connection request to server
      this.sendConnectionRequest();

      this.status = ConnectionStatus.CONNECTED;
      this.emit("status", this.status);
      this.reconnectCount = 0;

      console.log(
        "[UDP] Connected to server",
        this.config.serverAddress,
        this.config.port
      );
    } catch (error) {
      console.error("[UDP] Connection error:", error);
      this.status = ConnectionStatus.ERROR;
      this.emit("status", this.status);
      this.emit("error", error);
      this.attemptReconnect();
    }
  }

  /**
   * Set up socket event listeners
   */
  private setupSocketListeners(): void {
    if (!this.socket) return;

    // Handle incoming messages
    this.socket.on("message", (data: Buffer, rinfo: any) => {
      this.handleIncomingPacket(new Uint8Array(data));
      this.packetsReceived++;
    });

    // Handle errors
    this.socket.on("error", (err: Error) => {
      console.error("[UDP] Socket error:", err);
      this.emit("error", err);
    });

    // Handle socket close
    this.socket.on("close", () => {
      console.log("[UDP] Socket closed");
      if (this.status !== ConnectionStatus.DISCONNECTED) {
        this.attemptReconnect();
      }
    });
  }

  /**
   * Send initial connection request to server
   */
  private sendConnectionRequest(): void {
    const packet = new Uint8Array(8);
    packet[0] = 0xff; // Connection request magic byte
    packet[1] = 0x01; // Protocol version
    this.sendPacket(packet);
  }

  /**
   * Send packet to server
   */
  private sendPacket(data: Uint8Array): void {
    if (!this.socket || this.status !== ConnectionStatus.CONNECTED) {
      console.warn("[UDP] Cannot send packet, not connected");
      return;
    }

    this.socket.send(
      Buffer.from(data),
      0,
      data.length,
      this.config.port,
      this.config.serverAddress,
      (err: Error) => {
        if (err) {
          console.error("[UDP] Send error:", err);
        }
      }
    );
  }

  /**
   * Handle incoming UDP packet
   */
  private handleIncomingPacket(data: Uint8Array): void {
    if (data.length < 2) {
      console.warn("[UDP] Invalid packet size");
      return;
    }

    const packetType = data[0];

    try {
      switch (packetType) {
        case PacketType.AUDIO:
          this.handleAudioPacket(data);
          break;
        case PacketType.VIDEO:
          this.handleVideoPacket(data);
          break;
        case PacketType.SYNC:
          this.handleSyncPacket(data);
          break;
        case PacketType.HEARTBEAT:
          this.handleHeartbeat(data);
          break;
        default:
          console.warn("[UDP] Unknown packet type:", packetType);
      }
    } catch (error) {
      console.error("[UDP] Packet handling error:", error);
    }
  }

  /**
   * Parse and emit audio packet
   */
  private handleAudioPacket(data: Uint8Array): void {
    // Packet structure:
    // [0] = type (0x01)
    // [1-4] = timestamp (4 bytes)
    // [5-8] = sequence number (4 bytes)
    // [9-10] = sample rate (2 bytes)
    // [11] = channels (1 byte)
    // [12+] = opus data

    if (data.length < 13) {
      console.warn("[UDP] Invalid audio packet size");
      return;
    }

    const timestamp = new DataView(data.buffer).getUint32(1, true);
    const sequenceNumber = new DataView(data.buffer).getUint32(5, true);
    const sampleRate = new DataView(data.buffer).getUint16(9, true);
    const channels = data[11];
    const audioData = data.slice(12);

    // Check for packet loss
    if (sequenceNumber !== this.expectedSequenceNumber) {
      const lost = sequenceNumber - this.expectedSequenceNumber;
      this.packetsLost += lost;
      console.warn(
        `[UDP] Packet loss detected: expected ${this.expectedSequenceNumber}, got ${sequenceNumber}`
      );
    }
    this.expectedSequenceNumber = sequenceNumber + 1;

    const packet: AudioPacket = {
      type: PacketType.AUDIO,
      timestamp,
      sequenceNumber,
      data: audioData,
      sampleRate,
      channels,
    };

    this.emit("audio", packet);
  }

  /**
   * Parse and emit video packet
   */
  private handleVideoPacket(data: Uint8Array): void {
    // Packet structure:
    // [0] = type (0x02)
    // [1-4] = timestamp (4 bytes)
    // [5-8] = sequence number (4 bytes)
    // [9-10] = width (2 bytes)
    // [11-12] = height (2 bytes)
    // [13] = flags (bit 0 = isKeyFrame)
    // [14+] = video data

    if (data.length < 15) {
      console.warn("[UDP] Invalid video packet size");
      return;
    }

    const timestamp = new DataView(data.buffer).getUint32(1, true);
    const sequenceNumber = new DataView(data.buffer).getUint32(5, true);
    const width = new DataView(data.buffer).getUint16(9, true);
    const height = new DataView(data.buffer).getUint16(11, true);
    const isKeyFrame = (data[13] & 0x01) !== 0;
    const videoData = data.slice(14);

    const packet: VideoPacket = {
      type: PacketType.VIDEO,
      timestamp,
      sequenceNumber,
      data: videoData,
      width,
      height,
      isKeyFrame,
    };

    this.emit("video", packet);
  }

  /**
   * Handle sync packet for time synchronization
   */
  private handleSyncPacket(data: Uint8Array): void {
    if (data.length < 9) return;

    const serverTimestamp = new DataView(data.buffer).getUint32(1, true);
    const clientTimestamp = Date.now();

    const packet: SyncPacket = {
      type: PacketType.SYNC,
      serverTimestamp,
      clientTimestamp,
    };

    this.emit("sync", packet);
  }

  /**
   * Handle heartbeat packet
   */
  private handleHeartbeat(data: Uint8Array): void {
    // Respond to heartbeat
    const response = new Uint8Array([PacketType.HEARTBEAT, ...data.slice(1)]);
    this.sendPacket(response);
  }

  /**
   * Attempt to reconnect
   */
  private attemptReconnect(): void {
    if (this.reconnectCount >= (this.config.reconnectAttempts || 5)) {
      console.error("[UDP] Max reconnection attempts reached");
      this.status = ConnectionStatus.ERROR;
      this.emit("status", this.status);
      return;
    }

    this.reconnectCount++;
    console.log(`[UDP] Reconnecting... (attempt ${this.reconnectCount})`);

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, this.config.reconnectDelay || 2000);
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    console.log("[UDP] Disconnecting...");

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }

    this.status = ConnectionStatus.DISCONNECTED;
    this.emit("status", this.status);
  }

  /**
   * Get current connection status
   */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Get streaming statistics
   */
  getStats() {
    return {
      packetsReceived: this.packetsReceived,
      packetsLost: this.packetsLost,
      packetLossRate:
        this.packetsReceived > 0
          ? (this.packetsLost / (this.packetsReceived + this.packetsLost)) * 100
          : 0,
    };
  }
}
