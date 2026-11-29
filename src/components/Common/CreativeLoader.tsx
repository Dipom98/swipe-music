import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated, Dimensions, Easing } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Sparkles, Music } from "lucide-react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const SUBTITLES = [
  "Curating your personal sonic universe...",
  "Calibrating high-fidelity audio streams...",
  "Tuning into your musical frequency...",
  "Synthesizing your infinite feed...",
];

export const CreativeLoader: React.FC = () => {
  const [subtitleIndex, setSubtitleIndex] = useState(0);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const bar1 = useRef(new Animated.Value(0.3)).current;
  const bar2 = useRef(new Animated.Value(0.7)).current;
  const bar3 = useRef(new Animated.Value(0.5)).current;
  const bar4 = useRef(new Animated.Value(0.9)).current;
  const bar5 = useRef(new Animated.Value(0.4)).current;
  const shimmerAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    // 1. Subtle Subtitle Rotation
    const interval = setInterval(() => {
      setSubtitleIndex((prev) => (prev + 1) % SUBTITLES.length);
    }, 2400);

    // 2. Vinyl Rotation Animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 4000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // 3. Ambient Glow Pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 4. Equalizer Bars Dancing Animation
    const animateBar = (anim: Animated.Value, min: number, max: number, duration: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: max,
            duration: duration,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: min,
            duration: duration,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
        ])
      ).start();
    };

    animateBar(bar1, 0.2, 1.0, 380);
    animateBar(bar2, 0.3, 0.9, 450);
    animateBar(bar3, 0.4, 1.1, 320);
    animateBar(bar4, 0.2, 0.85, 490);
    animateBar(bar5, 0.3, 1.0, 360);

    // 5. Title Shimmer
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.6,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();

    return () => clearInterval(interval);
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      {/* Dynamic Ambient Background Glows */}
      <Animated.View
        style={[
          styles.glowCircle1,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.glowCircle2,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      {/* Center Stylized Neon Disc with Grooves */}
      <View style={styles.centerSection}>
        <Animated.View
          style={[
            styles.discContainer,
            {
              transform: [{ rotate: spin }],
            },
          ]}
        >
          {/* Outer Vinyl Ring */}
          <View style={styles.vinylRingOuter}>
            <View style={styles.vinylRingMiddle}>
              <View style={styles.vinylRingInner}>
                <LinearGradient
                  colors={["#38bdf8", "#818cf8", "#c084fc"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.discCore}
                >
                  <Music size={24} color="#ffffff" />
                </LinearGradient>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Dancing Spectrum Soundwaves below the disc */}
        <View style={styles.equalizerRow}>
          <Animated.View
            style={[
              styles.equalizerBar,
              {
                height: bar1.interpolate({
                  inputRange: [0, 1],
                  outputRange: [6, 32],
                }),
                backgroundColor: "#38bdf8",
              },
            ]}
          />
          <Animated.View
            style={[
              styles.equalizerBar,
              {
                height: bar2.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 36],
                }),
                backgroundColor: "#60a5fa",
              },
            ]}
          />
          <Animated.View
            style={[
              styles.equalizerBar,
              {
                height: bar3.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 42],
                }),
                backgroundColor: "#818cf8",
              },
            ]}
          />
          <Animated.View
            style={[
              styles.equalizerBar,
              {
                height: bar4.interpolate({
                  inputRange: [0, 1],
                  outputRange: [6, 30],
                }),
                backgroundColor: "#a78bfa",
              },
            ]}
          />
          <Animated.View
            style={[
              styles.equalizerBar,
              {
                height: bar5.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 38],
                }),
                backgroundColor: "#c084fc",
              },
            ]}
          />
        </View>

        {/* Brand Header */}
        <Animated.Text style={[styles.brandTitle, { opacity: shimmerAnim }]}>
          Swipe Music
        </Animated.Text>

        {/* Dynamic Micro-Badge */}
        <View style={styles.pillBadge}>
          <Sparkles size={12} color="#38bdf8" />
          <Text style={styles.pillText}>AI AUDIO ENGINE</Text>
        </View>

        {/* Subtitle with Fade */}
        <Text style={styles.subtext}>{SUBTITLES[subtitleIndex]}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#070709",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  glowCircle1: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    filter: "blur(60px)",
  },
  glowCircle2: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(168, 85, 247, 0.12)",
    filter: "blur(50px)",
    top: SCREEN_HEIGHT * 0.35,
  },
  centerSection: {
    alignItems: "center",
    gap: 16,
    zIndex: 10,
  },
  discContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#38bdf8",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  vinylRingOuter: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: "#111116",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  vinylRingMiddle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  vinylRingInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  discCore: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#818cf8",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  equalizerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    height: 44,
    marginTop: 4,
  },
  equalizerBar: {
    width: 5,
    borderRadius: 3,
  },
  brandTitle: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.6,
    marginTop: 4,
  },
  pillBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
  },
  pillText: {
    color: "#38bdf8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  subtext: {
    color: "#a1a1aa",
    fontSize: 13,
    fontWeight: "400",
    textAlign: "center",
    maxWidth: 280,
    marginTop: 2,
  },
});
