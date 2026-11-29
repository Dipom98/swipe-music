import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Circle,
} from "react-native-svg";

interface AppLogoProps {
  size?: number;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 32 }) => {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <Defs>
          {/* Background Gradient */}
          <LinearGradient id="logoBg" x1="0" y1="0" x2="100" y2="100">
            <Stop offset="0%" stopColor="#1e1b4b" />
            <Stop offset="100%" stopColor="#09090b" />
          </LinearGradient>

          {/* Accent Swipe Gradient */}
          <LinearGradient id="swipeGrad" x1="0" y1="0" x2="100" y2="100">
            <Stop offset="0%" stopColor="#38bdf8" />
            <Stop offset="50%" stopColor="#818cf8" />
            <Stop offset="100%" stopColor="#c084fc" />
          </LinearGradient>

          {/* Glow filter */}
          <LinearGradient id="glowGrad" x1="0" y1="0" x2="0" y2="100">
            <Stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#c084fc" stopOpacity="0.4" />
          </LinearGradient>
        </Defs>

        {/* Rounded Container */}
        <Rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="26"
          fill="url(#logoBg)"
          stroke="rgba(255, 255, 255, 0.15)"
          strokeWidth="3"
        />

        {/* Dynamic Vertical Swipe Soundwaves forming Musical Vibes */}
        {/* Left Swipe Bar */}
        <Rect
          x="24"
          y="35"
          width="11"
          height="34"
          rx="5.5"
          fill="url(#swipeGrad)"
        />

        {/* Center Peak Swipe Bar */}
        <Rect
          x="44.5"
          y="20"
          width="11"
          height="60"
          rx="5.5"
          fill="url(#swipeGrad)"
        />

        {/* Right Swipe Bar */}
        <Rect
          x="65"
          y="30"
          width="11"
          height="42"
          rx="5.5"
          fill="url(#swipeGrad)"
        />

        {/* Upper Connecting Audio Arc (Stylized Note Beam) */}
        <Path
          d="M29 35 C45 14, 55 14, 71 30"
          stroke="url(#swipeGrad)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Glowing Dots */}
        <Circle cx="29.5" cy="72" r="3" fill="#38bdf8" />
        <Circle cx="70.5" cy="74" r="3" fill="#c084fc" />
      </Svg>
    </View>
  );
};
