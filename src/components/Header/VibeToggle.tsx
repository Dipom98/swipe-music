import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Sparkles, Compass } from "lucide-react-native";

export type VibeMode = "VIBE" | "EXPLORE";

interface VibeToggleProps {
  mode: VibeMode;
  onToggle: (newMode: VibeMode) => void;
}

export const VibeToggle: React.FC<VibeToggleProps> = ({ mode, onToggle }) => {
  return (
    <View style={styles.container}>
      {/* Matching Vibe Button */}
      <TouchableOpacity
        style={[
          styles.tab,
          mode === "VIBE" && styles.activeTabVibe,
        ]}
        onPress={() => onToggle("VIBE")}
        activeOpacity={0.8}
      >
        <Sparkles
          size={13}
          color={mode === "VIBE" ? "#ffffff" : "#a1a1aa"}
        />
        <Text
          style={[
            styles.tabText,
            mode === "VIBE" ? styles.activeText : styles.inactiveText,
          ]}
        >
          My Vibe
        </Text>
      </TouchableOpacity>

      {/* Explore / Random Button */}
      <TouchableOpacity
        style={[
          styles.tab,
          mode === "EXPLORE" && styles.activeTabExplore,
        ]}
        onPress={() => onToggle("EXPLORE")}
        activeOpacity={0.8}
      >
        <Compass
          size={13}
          color={mode === "EXPLORE" ? "#ffffff" : "#a1a1aa"}
        />
        <Text
          style={[
            styles.tabText,
            mode === "EXPLORE" ? styles.activeText : styles.inactiveText,
          ]}
        >
          Explore
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    borderRadius: 20,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  activeTabVibe: {
    backgroundColor: "#2563eb",
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  activeTabExplore: {
    backgroundColor: "#d97706",
    shadowColor: "#f59e0b",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "600",
  },
  activeText: {
    color: "#ffffff",
  },
  inactiveText: {
    color: "#a1a1aa",
  },
});
