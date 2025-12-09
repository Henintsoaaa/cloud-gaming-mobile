/**
 * Main App Component
 * Entry point for the cloud gaming mobile app with screen navigation
 */

import React, { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RomListScreen } from "./src/screens/RomListScreen";
import { PlayGameScreen } from "./src/screens/PlayGameScreen";
import { Rom } from "./src/api";

type Screen = "romList" | "playGame";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("romList");
  const [selectedRom, setSelectedRom] = useState<Rom | null>(null);

  const handleSelectRom = (rom: Rom) => {
    setSelectedRom(rom);
    setCurrentScreen("playGame");
  };

  const handleBackToList = () => {
    setCurrentScreen("romList");
    setSelectedRom(null);
  };

  return (
    <SafeAreaProvider>
      {currentScreen === "romList" && (
        <RomListScreen onSelectRom={handleSelectRom} />
      )}
      {currentScreen === "playGame" && selectedRom && (
        <PlayGameScreen rom={selectedRom} onBack={handleBackToList} />
      )}
    </SafeAreaProvider>
  );
}
