import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Sparkles, Compass } from "lucide-react-native";
import { THEME } from "../../styles/theme";

export type VibeMode = "VIBE" | "EXPLORE";

interface VibeToggleProps {
  mode: VibeMode;
  onToggle: (newMode: VibeMode) => void;
}

export const VibeToggle: React.FC<VibeToggleProps> = ({ mode, onToggle }) => {
  return (
    <View style={styles.container}>
      {/* My Vibe Tab */}
      <TouchableOpacity
        style={[
          styles.tab,
          mode === "VIBE" && styles.activeTab,
        ]}
        onPress={() => onToggle("VIBE")}
        activeOpacity={0.85}
      >
        <Sparkles
          size={14}
          color={mode === "VIBE" ? "#FFFFFF" : THEME.colors.onSurfaceMuted}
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

      {/* Explore Tab */}
      <TouchableOpacity
        style={[
          styles.tab,
          mode === "EXPLORE" && styles.activeTab,
        ]}
        onPress={() => onToggle("EXPLORE")}
        activeOpacity={0.85}
      >
        <Compass
          size={14}
          color={mode === "EXPLORE" ? "#FFFFFF" : THEME.colors.onSurfaceMuted}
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
    alignItems: "center",
    backgroundColor: "rgba(42, 41, 48, 0.85)", // bg-dark-surface-container-high/85
    borderRadius: THEME.radii.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.25)",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: THEME.radii.pill,
  },
  activeTab: {
    backgroundColor: THEME.colors.brandCoral, // #FF3B5C
    shadowColor: THEME.colors.brandCoral,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 3,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
  },
  activeText: {
    color: "#FFFFFF",
  },
  inactiveText: {
    color: THEME.colors.onSurfaceMuted,
  },
});
