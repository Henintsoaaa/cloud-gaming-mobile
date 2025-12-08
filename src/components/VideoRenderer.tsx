/**
 * Video Renderer Component
 * Displays video frames from the game stream
 *
 * PLACEHOLDER: This is a simplified version.
 * For production, you need native H.264/VP8 decoding.
 */

import React, { useEffect, useRef, useState } from "react";
import { View, Image, StyleSheet, Text } from "react-native";
import { VideoPacket } from "../types/streaming.types";

interface VideoRendererProps {
  width: number;
  height: number;
}

export const VideoRenderer: React.FC<VideoRendererProps> = ({
  width,
  height,
}) => {
  const [currentFrame, setCurrentFrame] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(Date.now());

  /**
   * Handle incoming video packet
   */
  const handleVideoPacket = (packet: VideoPacket) => {
    try {
      // PLACEHOLDER: In production, you need to:
      // 1. Decode H.264/VP8 packet to raw frame data
      // 2. Convert to format suitable for display (e.g., base64 image or texture)
      // 3. Render using native video component or OpenGL

      // For demo purposes, we'll just track FPS
      frameCountRef.current++;

      const now = Date.now();
      if (now - lastFpsUpdateRef.current >= 1000) {
        setFps(frameCountRef.current);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
      }

      // NOTE: This is just for demonstration
      // Real implementation would decode and display the actual frame
      console.log(
        `[VideoRenderer] Frame ${packet.sequenceNumber}: ` +
          `${packet.width}x${packet.height}, ` +
          `${packet.data.length} bytes, ` +
          `keyframe: ${packet.isKeyFrame}`
      );
    } catch (error) {
      console.error("[VideoRenderer] Frame processing error:", error);
    }
  };

  return (
    <View style={[styles.container, { width, height }]}>
      {/* Placeholder video display */}
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>Video Stream</Text>
        <Text style={styles.infoText}>
          Resolution: {width}x{height}
        </Text>
        <Text style={styles.infoText}>FPS: {fps}</Text>
        <Text style={styles.noteText}>
          {"\n"}Note: Video decoding requires native implementation
        </Text>
      </View>

      {/* In production, use actual video surface */}
      {/* {currentFrame && (
        <Image
          source={{ uri: currentFrame }}
          style={styles.frame}
          resizeMode="contain"
        />
      )} */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    overflow: "hidden",
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  placeholderText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  infoText: {
    color: "#aaa",
    fontSize: 16,
    marginVertical: 4,
  },
  noteText: {
    color: "#666",
    fontSize: 12,
    textAlign: "center",
    marginTop: 20,
  },
  frame: {
    width: "100%",
    height: "100%",
  },
});

/**
 * PRODUCTION IMPLEMENTATION NOTES:
 *
 * For real video decoding and rendering, you need:
 *
 * 1. Native Video Decoder:
 *    - iOS: VideoToolbox (H.264 hardware acceleration)
 *    - Android: MediaCodec (H.264/VP8 hardware acceleration)
 *    - Create a React Native native module to interface with these APIs
 *
 * 2. Video Rendering:
 *    Option A: Use react-native-video with custom source
 *    Option B: Use OpenGL ES with react-native-webgl
 *    Option C: Create custom native view with Metal (iOS) or OpenGL (Android)
 *
 * 3. Low-latency considerations:
 *    - Use hardware decoding whenever possible
 *    - Minimize buffer size (1-2 frames)
 *    - Render frames as soon as they're decoded
 *    - Use B-frame skipping for ultra-low latency
 *
 * 4. Example native module structure:
 *
 * ```typescript
 * import { NativeModules, requireNativeComponent } from 'react-native';
 *
 * const { VideoDecoder } = NativeModules;
 * const VideoSurface = requireNativeComponent('VideoSurface');
 *
 * // Initialize decoder
 * await VideoDecoder.initialize(width, height, codec);
 *
 * // Decode frame
 * const decoded = await VideoDecoder.decode(packet.data, packet.isKeyFrame);
 *
 * // Render to surface
 * <VideoSurface
 *   style={{ width, height }}
 *   onFrameReady={handleFrame}
 * />
 * ```
 *
 * 5. Libraries to consider:
 *    - react-native-video: For video playback
 *    - react-native-webrtc: Has built-in H.264 support
 *    - FFmpeg-kit: For software decoding (higher latency)
 *    - Custom native module: Best performance
 */
