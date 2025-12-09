/**
 * Game Streaming Screen
 * Main screen that integrates WebRTC streaming and input controls
 */

import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { WebRTCManager } from "../services/WebRTCManager";
import { WebRTCVideoRenderer } from "../components/WebRTCVideoRenderer";
import { GBAController } from "../components/GBAController";
import { GBAButton } from "../types/streaming.types";
import { MediaStream } from "react-native-webrtc";

const { width, height } = Dimensions.get("window");

// Configuration - Update these with your server details
const SERVER_CONFIG = {
  serverUrl: "http://192.168.57.120:3000", // Replace with your server URL
  gameSessionId: "demo-session-123", // Game session ID
};

enum ConnectionStatus {
  DISCONNECTED = "disconnected",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  ERROR = "error",
}

export const GameStreamingScreen: React.FC = () => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    ConnectionStatus.DISCONNECTED
  );
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  const webrtcManagerRef = useRef<WebRTCManager | null>(null);

  /**
   * Initialize WebRTC streaming
   */
  const initializeStreaming = async () => {
    try {
      setError(null);
      setConnectionStatus(ConnectionStatus.CONNECTING);

      console.log("[App] Initializing WebRTC manager...");
      const manager = new WebRTCManager({
        serverUrl: SERVER_CONFIG.serverUrl,
        gameSessionId: SERVER_CONFIG.gameSessionId,
      });

      webrtcManagerRef.current = manager;

      // Set up event handlers
      manager.onVideoTrack((stream: MediaStream) => {
        console.log("[App] Video stream received");
        setVideoStream(stream);
      });

      manager.onConnected(() => {
        console.log("[App] WebRTC connected");
        setConnectionStatus(ConnectionStatus.CONNECTED);
      });

      manager.onDisconnected(() => {
        console.log("[App] WebRTC disconnected");
        setConnectionStatus(ConnectionStatus.DISCONNECTED);
        setVideoStream(null);
      });

      manager.onError((err: Error) => {
        console.error("[App] WebRTC error:", err);
        setError(err.message);
        setConnectionStatus(ConnectionStatus.ERROR);
      });

      // Connect to signaling server
      await manager.connect();

      // Create WebRTC session
      await manager.createSession();

      console.log("[App] WebRTC initialized successfully");
    } catch (err: any) {
      console.error("[App] Initialization error:", err);
      setError(err.message || "Failed to initialize streaming");
      setConnectionStatus(ConnectionStatus.ERROR);
    }
  };

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      console.log("[App] Cleaning up...");
      webrtcManagerRef.current?.disconnect();
    };
  }, []);

  /**
   * Handle button press
   */
  const handleButtonPress = (button: GBAButton) => {
    console.log("[App] Button pressed:", button);
    webrtcManagerRef.current?.sendInput(button, "pressed");
  };

  /**
   * Handle button release
   */
  const handleButtonRelease = (button: GBAButton) => {
    console.log("[App] Button released:", button);
    webrtcManagerRef.current?.sendInput(button, "released");
  };

  /**
   * Render connection status indicator
   */
  const renderStatusIndicator = () => {
    const statusColor =
      connectionStatus === ConnectionStatus.CONNECTED
        ? "#4caf50"
        : connectionStatus === ConnectionStatus.CONNECTING
        ? "#ff9800"
        : "#f44336";

    const statusText =
      connectionStatus === ConnectionStatus.CONNECTED
        ? "● Connected"
        : connectionStatus === ConnectionStatus.CONNECTING
        ? "⟳ Connecting..."
        : connectionStatus === ConnectionStatus.DISCONNECTED
        ? "○ Disconnected"
        : "✕ Error";

    return (
      <View style={[styles.statusIndicator, { backgroundColor: statusColor }]}>
        <Text style={styles.statusText}>{statusText}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header with status */}
      <View style={styles.header}>{renderStatusIndicator()}</View>

      {/* Video display area */}
      <View style={styles.videoContainer}>
        {connectionStatus === ConnectionStatus.CONNECTED && videoStream ? (
          <WebRTCVideoRenderer
            stream={videoStream}
            width={width}
            height={width * 0.67}
          />
        ) : connectionStatus === ConnectionStatus.CONNECTING ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>
              Connecting to WebRTC server...
            </Text>
          </View>
        ) : (
          <View style={styles.disconnectedContainer}>
            <Text style={styles.disconnectedTitle}>
              {error ? "Connection Error" : "Not Connected"}
            </Text>
            {error && <Text style={styles.errorText}>{error}</Text>}
            <TouchableOpacity
              style={styles.connectButton}
              onPress={initializeStreaming}
            >
              <Text style={styles.connectButtonText}>
                {error ? "Retry Connection" : "Connect to Server"}
              </Text>
            </TouchableOpacity>

            <View style={styles.configInfo}>
              <Text style={styles.configText}>Server Configuration:</Text>
              <Text style={styles.configText}>
                URL: {SERVER_CONFIG.serverUrl}
              </Text>
              <Text style={styles.configText}>
                Session: {SERVER_CONFIG.gameSessionId}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* GBA Controller */}
      {connectionStatus === ConnectionStatus.CONNECTED && (
        <GBAController
          onButtonPress={handleButtonPress}
          onButtonRelease={handleButtonRelease}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  header: {
    padding: 10,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  statusText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  statsContainer: {
    marginTop: 4,
  },
  statsText: {
    color: "#aaa",
    fontSize: 12,
    marginVertical: 2,
  },
  videoContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
    marginTop: 20,
  },
  disconnectedContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  disconnectedTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  errorText: {
    color: "#f44336",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  connectButton: {
    backgroundColor: "#2196f3",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 30,
  },
  connectButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  configInfo: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    padding: 15,
    borderRadius: 8,
    alignItems: "flex-start",
  },
  configText: {
    color: "#aaa",
    fontSize: 12,
    marginVertical: 2,
    fontFamily: "monospace",
  },
});
