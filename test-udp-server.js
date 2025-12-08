#!/usr/bin/env node

/**
 * UDP Test Server
 * Simple test server to verify mobile client UDP connectivity
 *
 * Usage: node test-udp-server.js
 */

const dgram = require("dgram");

const UDP_PORT = 9001;
const server = dgram.createSocket("udp4");

// Track connected clients
const clients = new Map();

// Packet builders
let sequenceNumber = 0;

function buildAudioPacket(size = 1000) {
  const packet = Buffer.alloc(12 + size);
  packet[0] = 0x01; // AUDIO type
  packet.writeUInt32LE(Date.now(), 1); // timestamp
  packet.writeUInt32LE(sequenceNumber++, 5); // sequence
  packet.writeUInt16LE(48000, 9); // sample rate
  packet[11] = 2; // channels
  // Fill with dummy data
  for (let i = 12; i < packet.length; i++) {
    packet[i] = Math.floor(Math.random() * 256);
  }
  return packet;
}

function buildVideoPacket(size = 5000) {
  const packet = Buffer.alloc(14 + size);
  packet[0] = 0x02; // VIDEO type
  packet.writeUInt32LE(Date.now(), 1); // timestamp
  packet.writeUInt32LE(sequenceNumber++, 5); // sequence
  packet.writeUInt16LE(240, 9); // width
  packet.writeUInt16LE(160, 11); // height
  packet[13] = sequenceNumber % 30 === 0 ? 0x01 : 0x00; // keyframe every 30 frames
  // Fill with dummy data
  for (let i = 14; i < packet.length; i++) {
    packet[i] = Math.floor(Math.random() * 256);
  }
  return packet;
}

// Handle incoming messages
server.on("message", (msg, rinfo) => {
  const clientId = `${rinfo.address}:${rinfo.port}`;

  // Check if this is a connection request
  if (msg[0] === 0xff && msg[1] === 0x01) {
    console.log(`\n✅ Client connected: ${clientId}`);
    clients.set(clientId, {
      address: rinfo.address,
      port: rinfo.port,
      lastSeen: Date.now(),
    });

    // Start sending packets to this client
    startStreamingToClient(clients.get(clientId));
  } else {
    console.log(`📥 Received ${msg.length} bytes from ${clientId}`);
  }
});

// Start streaming to a client
function startStreamingToClient(client) {
  // Send audio packets at ~50Hz (20ms intervals)
  const audioInterval = setInterval(() => {
    if (!clients.has(`${client.address}:${client.port}`)) {
      clearInterval(audioInterval);
      return;
    }

    const packet = buildAudioPacket(960); // Typical Opus frame size
    server.send(packet, client.port, client.address, (err) => {
      if (err) {
        console.error(
          `❌ Audio send error to ${client.address}:${client.port}:`,
          err.message
        );
        clients.delete(`${client.address}:${client.port}`);
        clearInterval(audioInterval);
      }
    });
  }, 20); // 20ms = 50Hz

  // Send video packets at ~30Hz (33ms intervals)
  const videoInterval = setInterval(() => {
    if (!clients.has(`${client.address}:${client.port}`)) {
      clearInterval(videoInterval);
      return;
    }

    const packet = buildVideoPacket(5000); // Typical H.264 frame size
    server.send(packet, client.port, client.address, (err) => {
      if (err) {
        console.error(
          `❌ Video send error to ${client.address}:${client.port}:`,
          err.message
        );
        clients.delete(`${client.address}:${client.port}`);
        clearInterval(videoInterval);
      }
    });
  }, 33); // 33ms = ~30Hz

  console.log(`📡 Started streaming to ${client.address}:${client.port}`);
}

// Server setup
server.on("listening", () => {
  const address = server.address();
  console.log("\n╔════════════════════════════════════════╗");
  console.log("║  UDP Test Server for Mobile Client   ║");
  console.log("╚════════════════════════════════════════╝");
  console.log(`\n🚀 Server listening on ${address.address}:${address.port}`);
  console.log("\n📱 Configure your mobile app:");
  console.log(`   serverAddress: "${getLocalIP()}"`);
  console.log(`   udpPort: ${address.port}`);
  console.log("\n⏳ Waiting for client connections...\n");
});

server.on("error", (err) => {
  console.error("❌ Server error:", err);
  server.close();
});

// Helper to get local IP
function getLocalIP() {
  const { networkInterfaces } = require("os");
  const nets = networkInterfaces();

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      // Skip internal and non-IPv4 addresses
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return "127.0.0.1";
}

// Bind server
server.bind(UDP_PORT);

// Cleanup on exit
process.on("SIGINT", () => {
  console.log("\n\n👋 Shutting down server...");
  server.close();
  process.exit(0);
});

// Stats reporter
setInterval(() => {
  if (clients.size > 0) {
    console.log(
      `📊 Active clients: ${clients.size} | Packets sent: ${sequenceNumber}`
    );
  }
}, 5000);
