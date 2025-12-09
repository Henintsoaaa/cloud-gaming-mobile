/**
 * WebRTC Video Renderer Component
 * Displays video stream from WebRTC connection
 */

import React, { useEffect, useRef } from "react";
import { View, StyleSheet } from "react-native";
import { RTCView, MediaStream } from "react-native-webrtc";

interface WebRTCVideoRendererProps {
  stream: MediaStream | null;
  width: number;
  height: number;
}

export const WebRTCVideoRenderer: React.FC<WebRTCVideoRendererProps> = ({
  stream,
  width,
  height,
}) => {
  return (
    <View style={[styles.container, { width, height }]}>
      {stream ? (
        <RTCView
          streamURL={stream.toURL()}
          style={styles.video}
          objectFit="contain"
          mirror={false}
        />
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#1a1a1a",
  },
});
