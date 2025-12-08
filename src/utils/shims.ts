/**
 * Node.js Global Shims
 * Provides missing Node.js globals for React Native environment
 */

// Polyfill for global objects
if (typeof global !== "undefined") {
  const g = global as any;

  // Buffer polyfill
  g.Buffer = g.Buffer || require("buffer").Buffer;

  // EventEmitter polyfill
  if (!g.EventEmitter) {
    g.EventEmitter = require("events").EventEmitter;
  }

  // Process polyfill
  if (!g.process) {
    g.process = require("process");
  }

  // Set nextTick if not available
  if (!g.process.nextTick) {
    g.process.nextTick = (callback: Function, ...args: any[]) => {
      setTimeout(() => callback(...args), 0);
    };
  }
}

export {};
