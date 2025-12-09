/**
 * WebRTC Manager for Mobile
 * Handles WebRTC peer connection, signaling, and data channels for game streaming
 */

import { io, Socket } from "socket.io-client";
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
  mediaDevices,
} from "react-native-webrtc";
import type RTCDataChannelType from "react-native-webrtc/lib/typescript/RTCDataChannel";
import type { RTCSessionDescriptionInit } from "react-native-webrtc/lib/typescript/RTCSessionDescription";
import type RTCPeerConnectionType from "react-native-webrtc/lib/typescript/RTCPeerConnection";

export interface WebRTCSessionInfo {
  sessionId: string;
  offer: RTCSessionDescriptionInit;
}

export interface WebRTCConfig {
  serverUrl: string;
  gameSessionId: string;
}

export class WebRTCManager {
  private socket: Socket | null = null;
  private peerConnection: RTCPeerConnectionType | null = null;
  private dataChannel: RTCDataChannelType | null = null;
  private webrtcSessionId: string | null = null;
  private gameSessionId: string;
  private serverUrl: string;

  // Callbacks
  private onVideoTrackCallback?: (stream: MediaStream) => void;
  private onAudioTrackCallback?: (stream: MediaStream) => void;
  private onConnectedCallback?: () => void;
  private onDisconnectedCallback?: () => void;
  private onErrorCallback?: (error: Error) => void;

  // ICE servers configuration
  private readonly iceServers = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  };

  constructor(config: WebRTCConfig) {
    this.serverUrl = config.serverUrl;
    this.gameSessionId = config.gameSessionId;
  }

  /**
   * Connect to WebRTC signaling server
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log("[WebRTC] Connecting to signaling server:", this.serverUrl);

      this.socket = io(`${this.serverUrl}/webrtc`, {
        transports: ["websocket"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 10000,
      });

      this.socket.on("connect", () => {
        console.log("[WebRTC] Connected to signaling server");
        this.setupSocketListeners();
        resolve();
      });

      this.socket.on("connect_error", (error) => {
        console.error("[WebRTC] Connection error:", error);
        reject(new Error(`Failed to connect: ${error.message}`));
      });

      this.socket.on("disconnect", (reason) => {
        console.log("[WebRTC] Disconnected from signaling server:", reason);
        this.onDisconnectedCallback?.();
      });

      this.socket.on("error", (error) => {
        console.error("[WebRTC] Socket error:", error);
        this.onErrorCallback?.(error);
      });
    });
  }

  /**
   * Set up WebSocket event listeners for signaling
   */
  private setupSocketListeners(): void {
    if (!this.socket) return;

    // Handle ICE candidates from server
    this.socket.on("ice-candidate", async (data: { candidate: any }) => {
      console.log("[WebRTC] Received ICE candidate from server");
      if (this.peerConnection && data.candidate) {
        try {
          await this.peerConnection.addIceCandidate(
            new RTCIceCandidate(data.candidate)
          );
        } catch (error) {
          console.error("[WebRTC] Error adding ICE candidate:", error);
        }
      }
    });

    // Handle connection status updates
    this.socket.on("connection-status", (data: { status: string }) => {
      console.log("[WebRTC] Connection status:", data.status);
      if (data.status === "connected") {
        this.onConnectedCallback?.();
      } else if (data.status === "disconnected") {
        this.onDisconnectedCallback?.();
      }
    });
  }

  /**
   * Create WebRTC session and start streaming
   */
  async createSession(): Promise<void> {
    if (!this.socket) {
      throw new Error("Not connected to signaling server");
    }

    console.log("[WebRTC] Creating session for game:", this.gameSessionId);

    return new Promise((resolve, reject) => {
      this.socket!.emit(
        "create-session",
        { gameSessionId: this.gameSessionId },
        async (response: any) => {
          if (!response.success) {
            reject(new Error(response.error || "Failed to create session"));
            return;
          }

          this.webrtcSessionId = response.sessionId;
          console.log("[WebRTC] Session created:", this.webrtcSessionId);

          try {
            // Create peer connection
            await this.setupPeerConnection();

            // Handle the offer from server
            await this.handleOffer(response.offer);

            resolve();
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Set up WebRTC peer connection
   */
  private async setupPeerConnection(): Promise<void> {
    this.peerConnection = new (RTCPeerConnection as any)(
      this.iceServers
    ) as RTCPeerConnectionType;

    // Handle ICE candidates
    (this.peerConnection as any).addEventListener(
      "icecandidate",
      (event: any) => {
        if (event.candidate && this.socket && this.webrtcSessionId) {
          console.log("[WebRTC] Sending ICE candidate to server");
          this.socket.emit("ice-candidate", {
            sessionId: this.webrtcSessionId,
            candidate: {
              candidate: event.candidate.candidate,
              sdpMLineIndex: event.candidate.sdpMLineIndex,
              sdpMid: event.candidate.sdpMid,
            },
          });
        }
      }
    );

    // Handle connection state changes
    (this.peerConnection as any).addEventListener(
      "connectionstatechange",
      () => {
        const state = this.peerConnection?.connectionState;
        console.log("[WebRTC] Connection state:", state);

        if (state === "connected") {
          console.log("[WebRTC] Peer connection established");
          this.onConnectedCallback?.();
        } else if (state === "disconnected" || state === "failed") {
          console.log("[WebRTC] Peer connection lost");
          this.onDisconnectedCallback?.();
        }
      }
    );

    // Handle ICE connection state changes
    (this.peerConnection as any).addEventListener(
      "iceconnectionstatechange",
      () => {
        const state = this.peerConnection?.iceConnectionState;
        console.log("[WebRTC] ICE connection state:", state);
      }
    );

    // Handle incoming tracks (video/audio)
    (this.peerConnection as any).addEventListener("track", (event: any) => {
      console.log("[WebRTC] Received track:", event.track.kind);

      if (event.streams && event.streams.length > 0) {
        const stream = event.streams[0];

        if (event.track.kind === "video") {
          console.log("[WebRTC] Video track received");
          this.onVideoTrackCallback?.(stream);
        } else if (event.track.kind === "audio") {
          console.log("[WebRTC] Audio track received");
          this.onAudioTrackCallback?.(stream);
        }
      }
    });

    // Handle incoming data channel from server
    (this.peerConnection as any).addEventListener(
      "datachannel",
      (event: any) => {
        console.log("[WebRTC] Data channel received from server");
        this.dataChannel = event.channel;
        this.setupDataChannelHandlers();
      }
    );

    console.log("[WebRTC] Peer connection created");
  }

  /**
   * Set up data channel event handlers
   */
  private setupDataChannelHandlers(): void {
    if (!this.dataChannel) return;

    (this.dataChannel as any).onopen = () => {
      console.log("[WebRTC] Data channel opened - ready for input");
    };

    (this.dataChannel as any).onclose = () => {
      console.log("[WebRTC] Data channel closed");
    };

    (this.dataChannel as any).onerror = (error: any) => {
      console.error("[WebRTC] Data channel error:", error);
    };

    (this.dataChannel as any).onmessage = (event: any) => {
      console.log("[WebRTC] Data channel message received:", event.data);
    };
  }

  /**
   * Handle offer from server
   */
  private async handleOffer(offer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peerConnection || !this.socket || !this.webrtcSessionId) {
      throw new Error("Peer connection not ready");
    }

    console.log("[WebRTC] Handling offer from server");

    // Set remote description
    await this.peerConnection!.setRemoteDescription(
      new (RTCSessionDescription as any)(offer)
    );

    // Create answer
    const answer = await this.peerConnection!.createAnswer();
    await this.peerConnection!.setLocalDescription(answer);

    // Send answer to server
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        "answer",
        {
          sessionId: this.webrtcSessionId,
          answer: answer,
        },
        (response: any) => {
          if (response.success) {
            console.log("[WebRTC] Answer sent successfully");
            resolve();
          } else {
            reject(new Error(response.error || "Failed to send answer"));
          }
        }
      );
    });
  }

  /**
   * Send input through data channel
   */
  sendInput(button: string, state: "pressed" | "released"): void {
    if (!this.dataChannel || this.dataChannel.readyState !== "open") {
      console.warn("[WebRTC] Data channel not ready");
      return;
    }

    const message = JSON.stringify({
      type: "input",
      button,
      state,
      timestamp: Date.now(),
    });

    try {
      this.dataChannel.send(message);
    } catch (error) {
      console.error("[WebRTC] Failed to send input:", error);
    }
  }

  /**
   * Close WebRTC session
   */
  async disconnect(): Promise<void> {
    console.log("[WebRTC] Disconnecting...");

    // Close data channel
    if (this.dataChannel) {
      this.dataChannel.close();
      this.dataChannel = null;
    }

    // Close peer connection
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    // Close socket connection
    if (this.socket && this.webrtcSessionId) {
      this.socket.emit("close-session", {
        sessionId: this.webrtcSessionId,
      });
      this.socket.disconnect();
      this.socket = null;
    }

    this.webrtcSessionId = null;

    console.log("[WebRTC] Disconnected");
  }

  /**
   * Event handlers
   */
  onVideoTrack(callback: (stream: MediaStream) => void): void {
    this.onVideoTrackCallback = callback;
  }

  onAudioTrack(callback: (stream: MediaStream) => void): void {
    this.onAudioTrackCallback = callback;
  }

  onConnected(callback: () => void): void {
    this.onConnectedCallback = callback;
  }

  onDisconnected(callback: () => void): void {
    this.onDisconnectedCallback = callback;
  }

  onError(callback: (error: Error) => void): void {
    this.onErrorCallback = callback;
  }

  /**
   * Get connection statistics
   */
  async getStats(): Promise<any> {
    if (!this.peerConnection) {
      return null;
    }

    try {
      const stats = await this.peerConnection.getStats();
      return stats;
    } catch (error) {
      console.error("[WebRTC] Failed to get stats:", error);
      return null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return (
      this.peerConnection?.connectionState === "connected" &&
      this.dataChannel?.readyState === "open"
    );
  }
}
