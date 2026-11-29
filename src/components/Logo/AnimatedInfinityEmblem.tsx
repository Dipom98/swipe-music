import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, Easing, Platform } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Path,
  Circle,
  G,
  Filter,
  FeGaussianBlur,
} from "react-native-svg";
import { THEME } from "../../styles/theme";

interface AnimatedInfinityEmblemProps {
  size?: number;
}

export const AnimatedInfinityEmblem: React.FC<AnimatedInfinityEmblemProps> = ({
  size = 176,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowRingAnim = useRef(new Animated.Value(0.4)).current;
  const particleTime = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Subtle rhythmic breathing
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 2. Ambient sonic glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowRingAnim, {
          toValue: 0.85,
          duration: 2000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(glowRingAnim, {
          toValue: 0.35,
          duration: 2000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 3. Continuous motion loop
    Animated.loop(
      Animated.timing(particleTime, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    ).start();
  }, []);

  // Web CSS for 60fps smooth stroke dash animation
  const webCss = `
    @keyframes infinityDashFlow {
      0% {
        stroke-dashoffset: 640;
      }
      100% {
        stroke-dashoffset: 0;
      }
    }
    @keyframes infinityReverseDash {
      0% {
        stroke-dashoffset: 0;
      }
      100% {
        stroke-dashoffset: -640;
      }
    }
    @keyframes emblemGlowBreath {
      0%, 100% {
        filter: drop-shadow(0 0 10px rgba(255, 59, 92, 0.45)) drop-shadow(0 0 25px rgba(255, 179, 182, 0.25));
      }
      50% {
        filter: drop-shadow(0 0 18px rgba(255, 59, 92, 0.8)) drop-shadow(0 0 35px rgba(98, 221, 160, 0.4));
      }
    }
    @keyframes soundwaveRipples {
      0% {
        transform: scale(0.85);
        opacity: 0.8;
      }
      100% {
        transform: scale(1.25);
        opacity: 0;
      }
    }
    .infinity-flow-path {
      animation: infinityDashFlow 3.2s linear infinite;
    }
    .infinity-spark-path {
      animation: infinityReverseDash 2.4s linear infinite;
    }
    .infinity-emblem-glow {
      animation: emblemGlowBreath 3.2s ease-in-out infinite;
    }
    .soundwave-ring {
      animation: soundwaveRipples 2.4s cubic-bezier(0.2, 0, 0, 1) infinite;
      transform-origin: center;
    }
  `;

  // Standard smooth lemniscate curve
  // Center (100, 75), right lobe radius ~45, left lobe radius ~45
  const infinityPath =
    "M 100 75 C 130 35, 172 35, 172 75 C 172 115, 130 115, 100 75 C 70 35, 28 35, 28 75 C 28 115, 70 115, 100 75 Z";

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {Platform.OS === "web" && (
        <style dangerouslySetInnerHTML={{ __html: webCss }} />
      )}

      {/* Ambient Pulsing Aura */}
      <Animated.View
        style={[
          styles.glowAura,
          {
            width: size * 1.08,
            height: size * 1.08,
            borderRadius: (size * 1.08) / 2,
            opacity: glowRingAnim,
          },
        ]}
      />

      {/* Main Container Card */}
      <Animated.View
        style={[
          styles.emblemCard,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <Svg
          width={size * 0.9}
          height={size * 0.9}
          viewBox="0 0 200 150"
          style={Platform.OS === "web" ? { className: "infinity-emblem-glow" } as any : undefined}
        >
          <Defs>
            {/* Coral to Neon Pink gradient */}
            <LinearGradient id="coralToPink" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FF3B5C" />
              <Stop offset="50%" stopColor="#FFB3B6" />
              <Stop offset="100%" stopColor="#62DDA0" />
            </LinearGradient>

            {/* Glowing Flow Beam gradient */}
            <LinearGradient id="flowBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FF3B5C" stopOpacity="0.1" />
              <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
              <Stop offset="100%" stopColor="#62DDA0" stopOpacity="0.1" />
            </LinearGradient>

            {/* Center Dark Radial */}
            <RadialGradient id="innerGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#2A2930" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#0E0E14" stopOpacity="0.95" />
            </RadialGradient>
          </Defs>

          {/* Inner Vignette Circle */}
          <Circle cx="100" cy="75" r="70" fill="url(#innerGlow)" />

          {/* Soundwave expanding rings */}
          <Circle
            cx="100"
            cy="75"
            r="60"
            stroke="rgba(255, 59, 92, 0.15)"
            strokeWidth="1.5"
            fill="none"
          />
          <Circle
            cx="100"
            cy="75"
            r="45"
            stroke="rgba(98, 221, 160, 0.12)"
            strokeWidth="1.2"
            fill="none"
          />

          {/* 1. Underlying Soft Glow Path */}
          <Path
            d={infinityPath}
            stroke="rgba(255, 59, 92, 0.25)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* 2. Base Infinity Body (Stitch Coral-Pink-Teal neon outline) */}
          <Path
            d={infinityPath}
            stroke="url(#coralToPink)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* 3. Luminous Traveling Light Comet (Flowing continuously along the path) */}
          <Path
            d={infinityPath}
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="60 260"
            fill="none"
            opacity="0.9"
            {...(Platform.OS === "web" ? ({ className: "infinity-flow-path" } as any) : {})}
          />

          {/* 4. Counter-spark particle flow for vibrant sonic energy */}
          <Path
            d={infinityPath}
            stroke="#62DDA0"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="30 290"
            fill="none"
            opacity="0.85"
            {...(Platform.OS === "web" ? ({ className: "infinity-spark-path" } as any) : {})}
          />

          {/* Center Soundwave Nodes */}
          <Circle cx="100" cy="75" r="3.5" fill="#FFB3B6" />
          <Circle cx="152" cy="75" r="2.5" fill="#62DDA0" opacity="0.8" />
          <Circle cx="48" cy="75" r="2.5" fill="#FF3B5C" opacity="0.8" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  glowAura: {
    position: "absolute",
    backgroundColor: "rgba(255, 59, 92, 0.15)",
    shadowColor: THEME.colors.brandCoral,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 25,
  },
  emblemCard: {
    backgroundColor: THEME.colors.surfaceLow, // #1B1B21
    borderWidth: 1.5,
    borderColor: "rgba(92, 63, 65, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 8,
  },
});
