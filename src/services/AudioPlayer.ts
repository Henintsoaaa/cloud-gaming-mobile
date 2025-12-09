/**
 * Audio Player Service
 * Handles audio decoding and playback with minimal buffering
 * Uses Expo Audio for audio playback
 */

import { setAudioModeAsync } from "expo-audio";
import { AudioPacket } from "../types/streaming.types";

export class AudioPlayer {
  private isInitialized = false;
  private audioQueue: AudioPacket[] = [];
  private isPlaying = false;
  private audioContext: any = null;
  private bufferSize = 3; // Minimal buffer: 3 packets (~10-30ms depending on packet size)
  private lastPlayedSequence = -1;

  /**
   * Initialize audio player with minimal latency settings
   */
  async initialize(): Promise<void> {
    try {
      // Set audio mode for low-latency playback
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionModeAndroid: "doNotMix",
        interruptionMode: "doNotMix",
        shouldRouteThroughEarpiece: false,
      });

      this.isInitialized = true;
      console.log("[AudioPlayer] Initialized with low-latency settings");
    } catch (error) {
      console.error("[AudioPlayer] Initialization error:", error);
      throw error;
    }
  }

  /**
   * Add audio packet to playback queue
   */
  enqueuePacket(packet: AudioPacket): void {
    if (!this.isInitialized) {
      console.warn("[AudioPlayer] Not initialized");
      return;
    }

    // Check for out-of-order packets
    if (packet.sequenceNumber <= this.lastPlayedSequence) {
      console.warn(
        "[AudioPlayer] Dropping late packet:",
        packet.sequenceNumber
      );
      return;
    }

    // Add to queue
    this.audioQueue.push(packet);

    // Sort by sequence number to handle any reordering
    this.audioQueue.sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    // Keep queue size small for low latency
    if (this.audioQueue.length > 10) {
      console.warn("[AudioPlayer] Queue too large, dropping old packets");
      this.audioQueue.shift();
    }

    // Start playback if buffer is ready
    if (this.audioQueue.length >= this.bufferSize && !this.isPlaying) {
      this.startPlayback();
    }
  }

  /**
   * Start audio playback
   */
  private async startPlayback(): Promise<void> {
    if (this.isPlaying || this.audioQueue.length === 0) return;

    this.isPlaying = true;
    console.log("[AudioPlayer] Starting playback");

    // Process audio queue
    this.processAudioQueue();
  }

  /**
   * Process audio queue and play packets
   */
  private async processAudioQueue(): Promise<void> {
    while (this.isPlaying && this.audioQueue.length > 0) {
      const packet = this.audioQueue.shift();
      if (!packet) break;

      try {
        await this.playAudioPacket(packet);
        this.lastPlayedSequence = packet.sequenceNumber;
      } catch (error) {
        console.error("[AudioPlayer] Playback error:", error);
      }

      // If queue is getting empty, we might need to buffer again
      if (this.audioQueue.length === 0) {
        console.log("[AudioPlayer] Buffer underrun, waiting for packets...");
        this.isPlaying = false;
        break;
      }
    }
  }

  /**
   * Decode and play a single audio packet
   * NOTE: This is a placeholder implementation.
   * For production, you would need a native Opus decoder module.
   */
  private async playAudioPacket(packet: AudioPacket): Promise<void> {
    // PLACEHOLDER: In production, you need to:
    // 1. Decode Opus data to PCM using a native decoder
    // 2. Convert PCM to a format that can be played
    // 3. Use expo-audio's AudioPlayer or native AudioContext for playback

    console.log(
      `[AudioPlayer] Playing packet ${packet.sequenceNumber} ` +
        `(${packet.data.length} bytes, ${packet.sampleRate}Hz, ${packet.channels}ch)`
    );

    // For now, we'll simulate playback delay
    // In production, this would be actual audio playback
    const duration =
      (packet.data.length / packet.sampleRate / packet.channels) * 1000;
    await new Promise((resolve) => setTimeout(resolve, duration));
  }

  /**
   * Stop audio playback
   */
  stop(): void {
    console.log("[AudioPlayer] Stopping playback");
    this.isPlaying = false;
    this.audioQueue = [];
    this.lastPlayedSequence = -1;
  }

  /**
   * Get buffer status
   */
  getBufferStatus() {
    return {
      queueLength: this.audioQueue.length,
      bufferSize: this.bufferSize,
      isPlaying: this.isPlaying,
      bufferHealth: (this.audioQueue.length / this.bufferSize) * 100,
    };
  }

  /**
   * Adjust buffer size dynamically based on network conditions
   */
  setBufferSize(size: number): void {
    this.bufferSize = Math.max(1, Math.min(size, 10)); // Keep between 1-10 packets
    console.log("[AudioPlayer] Buffer size set to:", this.bufferSize);
  }

  /**
   * Clear all buffered audio
   */
  flush(): void {
    this.audioQueue = [];
    console.log("[AudioPlayer] Buffer flushed");
  }
}

/**
 * PRODUCTION NOTE:
 *
 * For real-time audio with Opus decoding, you need to:
 *
 * 1. Install a native Opus decoder:
 *    - Option A: Use react-native-opus (if available)
 *    - Option B: Create a custom native module with libopus
 *    - Option C: Use WebAssembly Opus decoder
 *
 * 2. Use low-level audio APIs:
 *    - iOS: AudioQueue or AVAudioEngine
 *    - Android: AudioTrack with low-latency mode
 *    - Consider using react-native-audio-toolkit or similar
 *
 * 3. Implement proper buffering:
 *    - Use a circular buffer for PCM data
 *    - Implement jitter buffer for packet reordering
 *    - Add packet loss concealment (PLC)
 *
 * 4. Optimize for latency:
 *    - Use smallest possible buffer size (1-3 packets)
 *    - Enable hardware-accelerated decoding if available
 *    - Process packets on a separate thread
 *
 * Example native module structure:
 *
 * ```typescript
 * import { NativeModules } from 'react-native';
 * const { OpusDecoder } = NativeModules;
 *
 * const pcmData = await OpusDecoder.decode(packet.data, packet.sampleRate, packet.channels);
 * await AudioPlayer.playPCM(pcmData);
 * ```
 */
