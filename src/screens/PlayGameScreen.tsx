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
import {
  Rom,
  getServerUrl,
  createGameSession,
  startGameSession,
  stopGameSession,
} from "../api";

const { width } = Dimensions.get("window");

enum ConnectionStatus {
  DISCONNECTED = "disconnected",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  ERROR = "error",
}

interface GameStreamingScreenProps {
  rom: Rom;
  onBack: () => void;
}

export const PlayGameScreen: React.FC<GameStreamingScreenProps> = ({
  rom,
  onBack,
}) => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    ConnectionStatus.DISCONNECTED
  );
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const webrtcManagerRef = useRef<WebRTCManager | null>(null);

  /**
   * Initialize game session and WebRTC streaming
   */
  const initializeStreaming = async () => {
    try {
      setError(null);
      setConnectionStatus(ConnectionStatus.CONNECTING);

      console.log("[App] Creating game session for ROM:", rom.name);

      // Create game session on server
      const session = await createGameSession(rom.filePath, "webrtc");
      setSessionId(session.sessionId);
      console.log("[App] Game session created:", session.sessionId);

      // Start the game session
      await startGameSession(session.sessionId);
      console.log("[App] Game session started");

      // Initialize WebRTC manager
      console.log("[App] Initializing WebRTC manager...");
      const manager = new WebRTCManager({
        serverUrl: getServerUrl(),
        gameSessionId: session.sessionId,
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
      cleanupSession();
    };
  }, []);

  /**
   * Cleanup game session
   */
  const cleanupSession = async () => {
    try {
      webrtcManagerRef.current?.disconnect();

      if (sessionId) {
        await stopGameSession(sessionId);
        console.log("[App] Game session stopped");
      }
    } catch (err) {
      console.error("[App] Error cleaning up session:", err);
    }
  };

  /**
   * Handle back button press
   */
  const handleBack = async () => {
    await cleanupSession();
    onBack();
  };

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

      {/* Header with status and back button */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.gameName} numberOfLines={1}>
            {rom.name}
          </Text>
          {renderStatusIndicator()}
        </View>
        <View style={styles.headerRight} />
      </View>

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
            <Text style={styles.loadingText}>Starting game session...</Text>
            <Text style={styles.loadingSubtext}>
              Connecting to WebRTC server...
            </Text>
          </View>
        ) : (
          <View style={styles.disconnectedContainer}>
            <Text style={styles.disconnectedTitle}>
              {error ? "Connection Error" : "Ready to Play"}
            </Text>
            {error && <Text style={styles.errorText}>{error}</Text>}
            <TouchableOpacity
              style={styles.connectButton}
              onPress={initializeStreaming}
            >
              <Text style={styles.connectButtonText}>
                {error ? "Retry Connection" : "Start Game"}
              </Text>
            </TouchableOpacity>

            <View style={styles.configInfo}>
              <Text style={styles.configText}>Server: {getServerUrl()}</Text>
              <Text style={styles.configText}>ROM: {rom.filePath}</Text>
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
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  backButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backButtonText: {
    color: "#2196f3",
    fontSize: 16,
    fontWeight: "600",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  gameName: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    paddingHorizontal: 20,
  },
  headerRight: {
    width: 60,
  },
  statusIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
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
  loadingSubtext: {
    color: "#888",
    fontSize: 14,
    marginTop: 8,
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
