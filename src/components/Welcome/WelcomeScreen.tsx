import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Platform,
  SafeAreaView,
} from "react-native";
import { ArrowRight } from "lucide-react-native";
import { THEME } from "../../styles/theme";
import { AnimatedInfinityEmblem } from "../Logo/AnimatedInfinityEmblem";
import { EqualizerBars } from "../Common/EqualizerBars";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface WelcomeScreenProps {
  onEnter: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onEnter }) => {
  const loadProgress = useRef(new Animated.Value(0.15)).current;

  useEffect(() => {
    Animated.timing(loadProgress, {
      toValue: 1.0,
      duration: 1800,
      useNativeDriver: false,
    }).start();
  }, []);

  const progressWidth = loadProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["15%", "100%"],
  });

  return (
    <SafeAreaView style={styles.root}>
      {Platform.OS === "web" && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
            @keyframes sweepAnim {
              0% { width: 15%; }
              100% { width: 100%; }
            }
            .welcome-load-bar {
              animation: sweepAnim 1.8s cubic-bezier(0.2, 0, 0, 1) forwards;
            }
          `,
          }}
        />
      )}

      {/* Top subtle status indicator */}
      <View style={styles.header}>
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Ready to play</Text>
        </View>
      </View>

      {/* Center Emblem & Brand Wordmark */}
      <View style={styles.centerSection}>
        <AnimatedInfinityEmblem size={176} />

        <View style={styles.textContainer}>
          <Text style={styles.title}>Swipe Music</Text>
          <Text style={styles.subtitle}>
            Swipe up for your next sound. Stay for the ones that fit your vibe.
          </Text>
        </View>

        {/* 5-bar Equalizer Loading Indicator */}
        <View style={styles.equalizerContainer}>
          <EqualizerBars height={24} />
        </View>
      </View>

      {/* Bottom Loading Bar & Enter Action */}
      <View style={styles.footer}>
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                { width: progressWidth },
              ]}
            />
          </View>
          <Text style={styles.progressLabel}>
            Tuning your first random track...
          </Text>
        </View>

        {/* Primary Action Button */}
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={onEnter}
          activeOpacity={0.88}
        >
          <Text style={styles.buttonText}>Enter Swipe Music</Text>
          <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.surfaceLowest, // #0E0E14
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  header: {
    paddingTop: 12,
    alignItems: "center",
    width: "100%",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: THEME.radii.pill,
    backgroundColor: THEME.colors.surfaceLow, // #1B1B21
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.3)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.tertiary, // #62DDA0
  },
  statusText: {
    color: THEME.colors.onSurfaceMuted,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  centerSection: {
    alignItems: "center",
    gap: 24,
    marginVertical: "auto",
    width: "100%",
    maxWidth: 340,
  },
  textContainer: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
  },
  title: {
    color: THEME.colors.onSurface,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  subtitle: {
    color: THEME.colors.outline,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  equalizerContainer: {
    marginTop: 8,
  },
  footer: {
    width: "100%",
    maxWidth: 280,
    alignItems: "center",
    gap: 22,
    paddingBottom: 16,
  },
  progressContainer: {
    width: "100%",
    alignItems: "center",
    gap: 8,
  },
  progressTrack: {
    width: "100%",
    height: 4,
    borderRadius: THEME.radii.pill,
    backgroundColor: THEME.colors.surfaceHigh, // #2A2930
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: THEME.colors.brandCoral, // #FF3B5C
    borderRadius: THEME.radii.pill,
  },
  progressLabel: {
    color: THEME.colors.outline,
    fontSize: 12,
  },
  primaryButton: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.colors.brandCoral,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: THEME.radii.pill,
    shadowColor: THEME.colors.brandCoral,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
