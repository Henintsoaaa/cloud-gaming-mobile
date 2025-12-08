# Architecture Overview

This document provides a detailed overview of the mobile client architecture.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Mobile Application                          │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │         GameStreamingScreen (Main UI)                     │  │
│  │  ┌────────────┐  ┌──────────┐  ┌──────────────────────┐  │  │
│  │  │  Status    │  │  Stats   │  │  Connection Button   │  │  │
│  │  └────────────┘  └──────────┘  └──────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │           VideoRenderer                             │  │  │
│  │  │         (Video Display Area)                        │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │           GBAController                             │  │  │
│  │  │  [D-Pad]  [Start/Select]  [A][B]  [L][R]           │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
          │                    │                      │
          │                    │                      │
          ▼                    ▼                      ▼
   ┌──────────┐         ┌──────────┐         ┌──────────────┐
   │ UDP      │         │ Audio    │         │  Input       │
   │ Client   │────────►│ Player   │         │  Controller  │
   └──────────┘         └──────────┘         └──────────────┘
          │                                            │
          │ UDP                                        │ WebSocket
          │ Port 9001                                  │ Port 3000
          ▼                                            ▼
   ┌──────────────────────────────────────────────────────────┐
   │                    Game Server                           │
   │  ┌────────────┐                    ┌─────────────────┐   │
   │  │ UDP Server │                    │ WebSocket Server│   │
   │  │ (Audio/    │                    │ (Input          │   │
   │  │  Video)    │                    │  Commands)      │   │
   │  └────────────┘                    └─────────────────┘   │
   │         │                                    │            │
   │         └────────────┬───────────────────────┘            │
   │                      ▼                                    │
   │              ┌──────────────┐                            │
   │              │   Emulator   │                            │
   │              │   (GBA Core) │                            │
   │              └──────────────┘                            │
   └──────────────────────────────────────────────────────────┘
```

## Component Hierarchy

```
App.tsx
└── GameStreamingScreen
    ├── StatusIndicator (Connection status)
    ├── StatsDisplay (Network statistics)
    ├── VideoRenderer (Video display)
    │   └── Placeholder (waiting for native decoder)
    └── GBAController (Virtual gamepad)
        ├── D-Pad (Up, Down, Left, Right)
        ├── Action Buttons (A, B)
        ├── System Buttons (Start, Select)
        └── Shoulder Buttons (L, R)
```

## Service Layer Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Service Layer                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              UDPClient Service                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │ • Socket creation and binding                  │  │  │
│  │  │ • Packet reception and parsing                 │  │  │
│  │  │ • Sequence number tracking                     │  │  │
│  │  │ • Packet loss detection                        │  │  │
│  │  │ • Auto-reconnection                            │  │  │
│  │  │ • Event emission (audio, video, sync)          │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                      │                                      │
│         ┌────────────┴────────────┐                        │
│         ▼                         ▼                        │
│  ┌─────────────┐          ┌──────────────┐                │
│  │ AudioPlayer │          │VideoRenderer │                │
│  │  Service    │          │  (Component) │                │
│  │─────────────│          │──────────────│                │
│  │• Queue mgmt │          │• Frame parse │                │
│  │• Buffering  │          │• FPS track   │                │
│  │• Playback   │          │• Display     │                │
│  │• Latency    │          │  (pending    │                │
│  │  control    │          │   decoder)   │                │
│  └─────────────┘          └──────────────┘                │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │            InputController Service                   │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │ • WebSocket connection                         │  │  │
│  │  │ • Input command serialization                  │  │  │
│  │  │ • Batch command support                        │  │  │
│  │  │ • Auto-reconnection                            │  │  │
│  │  │ • Session management                           │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

### Audio Streaming Flow

```
Server                       Network                 Mobile App
┌────────┐                                          ┌──────────┐
│Emulator│                                          │UDPClient │
│  Core  │                                          └─────┬────┘
└───┬────┘                                                │
    │                                                     │
    │ PCM Audio                                           │
    ▼                                                     │
┌────────┐                                                │
│ Opus   │                                                │
│Encoder │                                                │
└───┬────┘                                                │
    │                                                     │
    │ Opus Data                                           │
    ▼                                                     │
┌────────┐      Build Audio Packet                       │
│ UDP    │      ┌──────────────────┐                     │
│Gateway │─────►│[Type|TS|Seq|SR| │                     │
└────────┘      │Channels|Data]    │                     │
                └────────┬─────────┘                     │
                         │                               │
                         │ UDP Packet                    │
                         │ Port 9001                     │
                         ▼                               ▼
                    ┌────────┐      Parse      ┌──────────────┐
                    │Network │─────────────────►│handleAudio   │
                    │        │   Extract fields │Packet()      │
                    └────────┘                  └──────┬───────┘
                                                       │
                                                       │ AudioPacket
                                                       ▼
                                                ┌──────────────┐
                                                │AudioPlayer   │
                                                │.enqueue()    │
                                                └──────┬───────┘
                                                       │
                                                       │ Buffering
                                                       ▼
                                                ┌──────────────┐
                                                │Opus Decoder  │
                                                │(Placeholder) │
                                                └──────┬───────┘
                                                       │
                                                       │ PCM
                                                       ▼
                                                ┌──────────────┐
                                                │Audio Output  │
                                                │(Speaker)     │
                                                └──────────────┘
```

### Input Command Flow

```
Mobile App                                           Server
┌──────────────┐                                  ┌────────────┐
│ GBAController│                                  │ WebSocket  │
│  Component   │                                  │  Gateway   │
└──────┬───────┘                                  └─────┬──────┘
       │                                                │
       │ Button Press/Release                          │
       ▼                                                │
┌──────────────┐                                       │
│ Handler      │                                       │
│onButtonPress/│                                       │
│Release()     │                                       │
└──────┬───────┘                                       │
       │                                                │
       │ GBAButton, pressed                            │
       ▼                                                │
┌──────────────┐                                       │
│Input         │                                       │
│Controller    │                                       │
│Service       │                                       │
└──────┬───────┘                                       │
       │                                                │
       │ Build InputCommand                            │
       │ {button, pressed, timestamp}                  │
       ▼                                                │
┌──────────────┐      Socket.IO                        │
│socket.emit() │      'input' event                    │
└──────┬───────┘      ────────────────────────────────►│
       │                                                │
       │                                                ▼
       │                                         ┌────────────┐
       │                                         │handleInput │
       │                                         │()          │
       │                                         └─────┬──────┘
       │                                               │
       │                                               │
       │                                               ▼
       │                                         ┌────────────┐
       │                                         │ Emulator   │
       │                                         │ Service    │
       │                                         └─────┬──────┘
       │                                               │
       │                                               ▼
       │                                         ┌────────────┐
       │                                         │ GBA Core   │
       │                                         │(libretro)  │
       │                                         └────────────┘
```

## Packet Structures

### Audio Packet (UDP)

```
Byte Offset │ Size │ Field           │ Description
────────────┼──────┼─────────────────┼─────────────────────────
     0      │  1   │ Type            │ 0x01 (AUDIO)
     1      │  4   │ Timestamp       │ uint32 (milliseconds)
     5      │  4   │ Sequence Number │ uint32
     9      │  2   │ Sample Rate     │ uint16 (Hz)
    11      │  1   │ Channels        │ uint8 (1=mono, 2=stereo)
    12      │  N   │ Data            │ Opus-encoded audio
```

### Video Packet (UDP)

```
Byte Offset │ Size │ Field           │ Description
────────────┼──────┼─────────────────┼─────────────────────────
     0      │  1   │ Type            │ 0x02 (VIDEO)
     1      │  4   │ Timestamp       │ uint32 (milliseconds)
     5      │  4   │ Sequence Number │ uint32
     9      │  2   │ Width           │ uint16 (pixels)
    11      │  2   │ Height          │ uint16 (pixels)
    13      │  1   │ Flags           │ bit 0: isKeyFrame
    14      │  N   │ Data            │ H.264 encoded video
```

### Input Command (WebSocket)

```json
{
  "button": "A" | "B" | "START" | "SELECT" |
            "UP" | "DOWN" | "LEFT" | "RIGHT" | "L" | "R",
  "pressed": true | false,
  "timestamp": 1234567890
}
```

## State Management

### Connection States

```
DISCONNECTED ──connect()──► CONNECTING ──success──► CONNECTED
     ▲                          │                        │
     │                          │                        │
     │                       error/                   error/
     │                       timeout                  closed
     │                          │                        │
     │                          ▼                        ▼
     └──────────────────────► ERROR ◄────────────────────┘
                                 │
                                 │ retry
                                 │
                                 ▼
                           CONNECTING
```

### Audio Buffer States

```
EMPTY ──receive packet──► BUFFERING ──reach threshold──► PLAYING
  ▲                           │                              │
  │                           │                              │
  │                      underrun                      consume all
  │                           │                              │
  └───────────────────────────┴──────────────────────────────┘
```

## Threading Model

```
┌─────────────────────────────────────────────────────────┐
│                     Main Thread                         │
│  • UI Rendering                                         │
│  • Touch events                                         │
│  • State management                                     │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ Events
                       │
┌──────────────────────┴──────────────────────────────────┐
│                  Network Thread                         │
│  • UDP socket I/O                                       │
│  • WebSocket I/O                                        │
│  • Packet parsing                                       │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ Callbacks
                       │
┌──────────────────────┴──────────────────────────────────┐
│                  Audio Thread                           │
│  • Buffer management                                    │
│  • Audio decoding (when implemented)                    │
│  • Audio playback                                       │
└─────────────────────────────────────────────────────────┘
```

## Performance Considerations

### Latency Optimization

```
Target: 10-30ms total latency

Network Latency:      5-15ms  (UDP transmission)
Buffer Delay:         10-30ms (Audio buffer: 1-3 packets)
Decoding:             2-5ms   (Hardware Opus decoder)
Rendering:            1-2ms   (Audio output)
────────────────────────────
Total:                18-52ms
```

### Memory Management

```
Component           Memory Usage    Notes
──────────────────────────────────────────────────────
UDP Socket Buffer   64 KB          Kernel buffer
Audio Queue         ~100 KB        3 packets @ 32KB
Video Frame Buffer  ~600 KB        2 frames @ 240x160x4
Total Runtime       ~1 MB          Approximate
```

## Error Handling

```
Error Type          Handler                 Recovery
───────────────────────────────────────────────────────────
Network Error       Log + Reconnect         Auto-retry
Packet Loss         Log + Continue          Skip frame
Invalid Packet      Log + Discard           Continue
Decode Error        Log + Skip              Drop packet
Buffer Underrun     Log + Rebuffer          Pause/resume
Connection Timeout  Log + Reconnect         User prompt
```

## Extension Points

### Adding New Packet Types

1. Add to `PacketType` enum in `streaming.types.ts`
2. Create packet interface
3. Add handler in `UDPClient.handleIncomingPacket()`
4. Implement processing logic

### Adding New Input Types

1. Add button to `GBAButton` enum
2. Update `GBAController` UI
3. Add mapping in server's input handler

### Adding Custom Statistics

1. Update `StreamingStats` interface
2. Track in relevant service
3. Display in `GameStreamingScreen`

---

This architecture provides a solid foundation for low-latency cloud gaming while maintaining modularity and extensibility.
