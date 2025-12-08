/**
 * Game Streaming Screen
 * Main screen that integrates UDP streaming, video rendering, and input controls
 */

import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { UDPClient } from "../services/UDPClient";
import { AudioPlayer } from "../services/AudioPlayer";
import { InputController } from "../services/InputController";
import { VideoRenderer } from "../components/VideoRenderer";
import { GBAController } from "../components/GBAController";
import {
  AudioPacket,
  VideoPacket,
  ConnectionStatus,
  GBAButton,
  StreamingStats,
} from "../types/streaming.types";

const { width, height } = Dimensions.get("window");

// Configuration - Update these with your server details
const SERVER_CONFIG = {
  serverAddress: "192.168.1.100", // Replace with your server IP
  udpPort: 9001, // UDP port for audio/video
  wsUrl: "http://192.168.1.100:3000", // WebSocket URL for input
  sessionId: "demo-session-123",
};

export const GameStreamingScreen: React.FC = () => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    ConnectionStatus.DISCONNECTED
  );
  const [stats, setStats] = useState<Partial<StreamingStats>>({
    latency: 0,
    packetsReceived: 0,
    packetsLost: 0,
    fps: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const udpClientRef = useRef<UDPClient | null>(null);
  const audioPlayerRef = useRef<AudioPlayer | null>(null);
  const inputControllerRef = useRef<InputController | null>(null);

  /**
   * Initialize all streaming services
   */
  const initializeStreaming = async () => {
    try {
      setError(null);
      setConnectionStatus(ConnectionStatus.CONNECTING);

      // Initialize audio player
      console.log("[App] Initializing audio player...");
      audioPlayerRef.current = new AudioPlayer();
      await audioPlayerRef.current.initialize();

      // Initialize UDP client for audio/video
      console.log("[App] Initializing UDP client...");
      udpClientRef.current = new UDPClient({
        serverAddress: SERVER_CONFIG.serverAddress,
        port: SERVER_CONFIG.udpPort,
      });

      // Set up UDP event listeners
      udpClientRef.current.on("status", (status: ConnectionStatus) => {
        console.log("[App] Connection status:", status);
        setConnectionStatus(status);
      });

      udpClientRef.current.on("audio", (packet: AudioPacket) => {
        // Feed audio packets to audio player
        audioPlayerRef.current?.enqueuePacket(packet);
      });

      udpClientRef.current.on("video", (packet: VideoPacket) => {
        // Handle video packets (placeholder - needs native decoding)
        console.log(`[App] Video packet: ${packet.sequenceNumber}`);
      });

      udpClientRef.current.on("error", (err: Error) => {
        console.error("[App] UDP error:", err);
        setError(err.message);
      });

      // Connect UDP client
      await udpClientRef.current.connect();

      // Initialize input controller
      console.log("[App] Initializing input controller...");
      inputControllerRef.current = new InputController({
        serverUrl: SERVER_CONFIG.wsUrl,
        sessionId: SERVER_CONFIG.sessionId,
      });

      await inputControllerRef.current.connect();

      setConnectionStatus(ConnectionStatus.CONNECTED);
      console.log("[App] All services initialized successfully");

      // Start stats update interval
      startStatsUpdate();
    } catch (err: any) {
      console.error("[App] Initialization error:", err);
      setError(err.message || "Failed to initialize streaming");
      setConnectionStatus(ConnectionStatus.ERROR);
    }
  };

  /**
   * Start periodic stats update
   */
  const startStatsUpdate = () => {
    const interval = setInterval(() => {
      if (udpClientRef.current) {
        const udpStats = udpClientRef.current.getStats();
        setStats((prevStats) => ({
          ...prevStats,
          packetsReceived: udpStats.packetsReceived,
          packetsLost: udpStats.packetsLost,
        }));
      }
    }, 1000);

    return () => clearInterval(interval);
  };

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      console.log("[App] Cleaning up...");
      udpClientRef.current?.disconnect();
      audioPlayerRef.current?.stop();
      inputControllerRef.current?.disconnect();
    };
  }, []);

  /**
   * Handle button press
   */
  const handleButtonPress = (button: GBAButton) => {
    console.log("[App] Button pressed:", button);
    inputControllerRef.current?.pressButton(button);
  };

  /**
   * Handle button release
   */
  const handleButtonRelease = (button: GBAButton) => {
    console.log("[App] Button released:", button);
    inputControllerRef.current?.releaseButton(button);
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

    return (
      <View style={[styles.statusIndicator, { backgroundColor: statusColor }]}>
        <Text style={styles.statusText}>
          {connectionStatus === ConnectionStatus.CONNECTED && "● Connected"}
          {connectionStatus === ConnectionStatus.CONNECTING &&
            "⟳ Connecting..."}
          {connectionStatus === ConnectionStatus.DISCONNECTED &&
            "○ Disconnected"}
          {connectionStatus === ConnectionStatus.ERROR && "✕ Error"}
        </Text>
      </View>
    );
  };

  /**
   * Render stats display
   */
  const renderStats = () => (
    <View style={styles.statsContainer}>
      <Text style={styles.statsText}>
        Packets: {stats.packetsReceived} | Lost: {stats.packetsLost}
      </Text>
      <Text style={styles.statsText}>
        Latency: {stats.latency}ms | FPS: {stats.fps}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header with status and stats */}
      <View style={styles.header}>
        {renderStatusIndicator()}
        {connectionStatus === ConnectionStatus.CONNECTED && renderStats()}
      </View>

      {/* Video display area */}
      <View style={styles.videoContainer}>
        {connectionStatus === ConnectionStatus.CONNECTED ? (
          <VideoRenderer width={width} height={width * 0.67} />
        ) : connectionStatus === ConnectionStatus.CONNECTING ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>Connecting to server...</Text>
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
                UDP: {SERVER_CONFIG.serverAddress}:{SERVER_CONFIG.udpPort}
              </Text>
              <Text style={styles.configText}>WS: {SERVER_CONFIG.wsUrl}</Text>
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
