/**
 * GBA Controller Component
 * Virtual gamepad for GBA emulator controls
 */

import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { GBAButton } from "../types/streaming.types";

interface GBAControllerProps {
  onButtonPress: (button: GBAButton) => void;
  onButtonRelease: (button: GBAButton) => void;
}

export const GBAController: React.FC<GBAControllerProps> = ({
  onButtonPress,
  onButtonRelease,
}) => {
  const handlePressIn = (button: GBAButton) => {
    onButtonPress(button);
  };

  const handlePressOut = (button: GBAButton) => {
    onButtonRelease(button);
  };

  return (
    <View style={styles.container}>
      {/* D-Pad (Left side) */}
      <View style={styles.dpad}>
        {/* Up button */}
        <TouchableOpacity
          style={[styles.dpadButton, styles.dpadUp]}
          onPressIn={() => handlePressIn(GBAButton.UP)}
          onPressOut={() => handlePressOut(GBAButton.UP)}
          activeOpacity={0.7}
        >
          <Text style={styles.dpadText}>▲</Text>
        </TouchableOpacity>

        {/* Left and Right buttons */}
        <View style={styles.dpadMiddle}>
          <TouchableOpacity
            style={[styles.dpadButton, styles.dpadLeft]}
            onPressIn={() => handlePressIn(GBAButton.LEFT)}
            onPressOut={() => handlePressOut(GBAButton.LEFT)}
            activeOpacity={0.7}
          >
            <Text style={styles.dpadText}>◄</Text>
          </TouchableOpacity>

          <View style={styles.dpadCenter} />

          <TouchableOpacity
            style={[styles.dpadButton, styles.dpadRight]}
            onPressIn={() => handlePressIn(GBAButton.RIGHT)}
            onPressOut={() => handlePressOut(GBAButton.RIGHT)}
            activeOpacity={0.7}
          >
            <Text style={styles.dpadText}>►</Text>
          </TouchableOpacity>
        </View>

        {/* Down button */}
        <TouchableOpacity
          style={[styles.dpadButton, styles.dpadDown]}
          onPressIn={() => handlePressIn(GBAButton.DOWN)}
          onPressOut={() => handlePressOut(GBAButton.DOWN)}
          activeOpacity={0.7}
        >
          <Text style={styles.dpadText}>▼</Text>
        </TouchableOpacity>
      </View>

      {/* Center buttons (Select/Start) */}
      <View style={styles.centerButtons}>
        <TouchableOpacity
          style={styles.selectButton}
          onPressIn={() => handlePressIn(GBAButton.SELECT)}
          onPressOut={() => handlePressOut(GBAButton.SELECT)}
          activeOpacity={0.7}
        >
          <Text style={styles.centerButtonText}>SELECT</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.startButton}
          onPressIn={() => handlePressIn(GBAButton.START)}
          onPressOut={() => handlePressOut(GBAButton.START)}
          activeOpacity={0.7}
        >
          <Text style={styles.centerButtonText}>START</Text>
        </TouchableOpacity>
      </View>

      {/* Action buttons (Right side) */}
      <View style={styles.actionButtons}>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.buttonB]}
            onPressIn={() => handlePressIn(GBAButton.B)}
            onPressOut={() => handlePressOut(GBAButton.B)}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>B</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.buttonA]}
            onPressIn={() => handlePressIn(GBAButton.A)}
            onPressOut={() => handlePressOut(GBAButton.A)}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>A</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Shoulder buttons */}
      <View style={styles.shoulderButtons}>
        <TouchableOpacity
          style={styles.shoulderButton}
          onPressIn={() => handlePressIn(GBAButton.L)}
          onPressOut={() => handlePressOut(GBAButton.L)}
          activeOpacity={0.7}
        >
          <Text style={styles.shoulderButtonText}>L</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.shoulderButton}
          onPressIn={() => handlePressIn(GBAButton.R)}
          onPressOut={() => handlePressOut(GBAButton.R)}
          activeOpacity={0.7}
        >
          <Text style={styles.shoulderButtonText}>R</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const { width } = Dimensions.get("window");
const buttonSize = 60;
const dpadButtonSize = 50;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 200,
    position: "relative",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },

  // D-Pad styles
  dpad: {
    position: "absolute",
    left: 30,
    bottom: 30,
    width: dpadButtonSize * 3,
    height: dpadButtonSize * 3,
  },
  dpadButton: {
    backgroundColor: "rgba(100, 100, 100, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  dpadUp: {
    width: dpadButtonSize,
    height: dpadButtonSize,
    alignSelf: "center",
    marginBottom: 2,
  },
  dpadMiddle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dpadLeft: {
    width: dpadButtonSize,
    height: dpadButtonSize,
    marginRight: 2,
  },
  dpadCenter: {
    width: dpadButtonSize,
    height: dpadButtonSize,
    backgroundColor: "rgba(50, 50, 50, 0.5)",
    borderRadius: 8,
  },
  dpadRight: {
    width: dpadButtonSize,
    height: dpadButtonSize,
    marginLeft: 2,
  },
  dpadDown: {
    width: dpadButtonSize,
    height: dpadButtonSize,
    alignSelf: "center",
    marginTop: 2,
  },
  dpadText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },

  // Center buttons
  centerButtons: {
    position: "absolute",
    left: width / 2 - 80,
    bottom: 40,
    flexDirection: "row",
    gap: 20,
  },
  selectButton: {
    backgroundColor: "rgba(100, 100, 100, 0.8)",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  startButton: {
    backgroundColor: "rgba(100, 100, 100, 0.8)",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  centerButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },

  // Action buttons
  actionButtons: {
    position: "absolute",
    right: 30,
    bottom: 50,
    gap: 20,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  actionButton: {
    width: buttonSize,
    height: buttonSize,
    borderRadius: buttonSize / 2,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  buttonA: {
    backgroundColor: "rgba(220, 50, 50, 0.9)",
  },
  buttonB: {
    backgroundColor: "rgba(220, 180, 50, 0.9)",
    marginRight: 70,
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },

  // Shoulder buttons
  shoulderButtons: {
    position: "absolute",
    top: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  shoulderButton: {
    backgroundColor: "rgba(80, 80, 80, 0.9)",
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  shoulderButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
