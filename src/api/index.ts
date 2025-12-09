/**
 * API Service for Cloud Gaming Mobile
 * Handles communication with the game server
 */

// Server configuration - Update with your server IP
const SERVER_URL = "http://192.168.57.120:3000";
const API_URL = `${SERVER_URL}/api`;

// Custom API Error class
export class ApiError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(
    message: string,
    status?: number,
    isNetworkError: boolean = false
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

// Helper function to handle fetch with error handling
async function fetchWithErrorHandling<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new ApiError(
        errorText || `HTTP Error ${response.status}`,
        response.status,
        false
      );
    }

    const text = await response.text();
    if (!text) return {} as T;
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Network error (server not started, no connection, etc.)
    if (error instanceof TypeError) {
      throw new ApiError(
        "Cannot connect to server. Please check if the server is running.",
        undefined,
        true
      );
    }

    throw new ApiError("An unexpected error occurred", undefined, false);
  }
}

// Types
export interface Rom {
  id: string;
  name: string;
  console: "GBA";
  filePath: string;
  imagePath?: string;
  description?: string;
  uploadedAt: string;
}

export interface GameSession {
  sessionId: string;
  status: string;
  romPath: string;
  streamMode: StreamMode;
}

export type StreamMode = "websocket" | "webrtc" | "both";

export type InputButton =
  | "UP"
  | "DOWN"
  | "LEFT"
  | "RIGHT"
  | "A"
  | "B"
  | "L"
  | "R"
  | "START"
  | "SELECT";

export type InputState = "down" | "up";

// Configuration exports
export const getServerUrl = () => SERVER_URL;

// ROM API Functions
export async function getAllRoms(): Promise<Rom[]> {
  return fetchWithErrorHandling<Rom[]>(`${API_URL}/roms`);
}

export async function getRomById(id: string): Promise<Rom> {
  return fetchWithErrorHandling<Rom>(`${API_URL}/roms/${id}`);
}

// Game Session API Functions
export async function createGameSession(
  romPath: string,
  streamMode: StreamMode = "webrtc"
): Promise<GameSession> {
  return fetchWithErrorHandling<GameSession>(`${API_URL}/emulator/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ romPath, streamMode }),
  });
}

export async function startGameSession(sessionId: string): Promise<void> {
  return fetchWithErrorHandling<void>(
    `${API_URL}/emulator/sessions/${sessionId}/start`,
    {
      method: "POST",
    }
  );
}

export async function stopGameSession(sessionId: string): Promise<void> {
  return fetchWithErrorHandling<void>(
    `${API_URL}/emulator/sessions/${sessionId}`,
    {
      method: "DELETE",
    }
  );
}

export async function getGameSession(sessionId: string): Promise<GameSession> {
  return fetchWithErrorHandling<GameSession>(
    `${API_URL}/emulator/sessions/${sessionId}`
  );
}
