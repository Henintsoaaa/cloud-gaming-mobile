/**
 * Input Controller Service
 * Sends player input commands to the game server via WebSocket
 */

import io, { Socket } from "socket.io-client";
import { GBAButton, InputCommand } from "../types/streaming.types";

export interface InputControllerConfig {
  serverUrl: string;
  sessionId: string;
}

export class InputController {
  private socket: Socket | null = null;
  private config: InputControllerConfig;
  private connected = false;

  constructor(config: InputControllerConfig) {
    this.config = config;
  }

  /**
   * Connect to WebSocket server for sending input commands
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log("[InputController] Connecting to:", this.config.serverUrl);

        this.socket = io(this.config.serverUrl, {
          transports: ["websocket"],
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          query: {
            sessionId: this.config.sessionId,
          },
        });

        this.socket.on("connect", () => {
          console.log("[InputController] Connected");
          this.connected = true;
          resolve();
        });

        this.socket.on("disconnect", () => {
          console.log("[InputController] Disconnected");
          this.connected = false;
        });

        this.socket.on("error", (error: any) => {
          console.error("[InputController] Error:", error);
          reject(error);
        });

        // Subscribe to input channel
        this.socket.emit("subscribe", {
          sessionId: this.config.sessionId,
          channel: "input",
        });
      } catch (error) {
        console.error("[InputController] Connection error:", error);
        reject(error);
      }
    });
  }

  /**
   * Send button press event
   */
  pressButton(button: GBAButton): void {
    this.sendInput(button, true);
  }

  /**
   * Send button release event
   */
  releaseButton(button: GBAButton): void {
    this.sendInput(button, false);
  }

  /**
   * Send input command to server
   */
  private sendInput(button: GBAButton, pressed: boolean): void {
    if (!this.socket || !this.connected) {
      console.warn("[InputController] Not connected, cannot send input");
      return;
    }

    const command: InputCommand = {
      button,
      pressed,
      timestamp: Date.now(),
    };

    console.log(
      `[InputController] Sending: ${button} ${pressed ? "pressed" : "released"}`
    );

    this.socket.emit("input", command);
  }

  /**
   * Send multiple button states (for simultaneous presses)
   */
  sendButtonStates(states: Map<GBAButton, boolean>): void {
    if (!this.socket || !this.connected) {
      console.warn("[InputController] Not connected, cannot send input");
      return;
    }

    const commands: InputCommand[] = [];
    const timestamp = Date.now();

    states.forEach((pressed, button) => {
      commands.push({ button, pressed, timestamp });
    });

    this.socket.emit("input-batch", commands);
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    if (this.socket) {
      console.log("[InputController] Disconnecting...");
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected;
  }
}
