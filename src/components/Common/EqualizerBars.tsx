import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, Easing, Platform } from "react-native";
import { THEME } from "../../styles/theme";

interface EqualizerBarsProps {
  height?: number;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({ height = 24 }) => {
  const bar1 = useRef(new Animated.Value(0.4)).current;
  const bar2 = useRef(new Animated.Value(0.8)).current;
  const bar3 = useRef(new Animated.Value(0.3)).current;
  const bar4 = useRef(new Animated.Value(0.9)).current;
  const bar5 = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animateBar = (anim: Animated.Value, min: number, max: number, duration: number, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: max,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: min,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      ).start();
    };

    animateBar(bar1, 0.25, 1.0, 480, 0);
    animateBar(bar2, 0.35, 1.0, 520, 180);
    animateBar(bar3, 0.2, 0.85, 420, 320);
    animateBar(bar4, 0.3, 1.0, 460, 120);
    animateBar(bar5, 0.25, 0.9, 500, 260);
  }, []);

  return (
    <View style={[styles.container, { height }]}>
      {Platform.OS === "web" && (
        <style dangerouslySetInnerHTML={{
          __html: `
            @keyframes eqPulseStitch {
              0%, 100% { transform: scaleY(0.35); opacity: 0.6; }
              50% { transform: scaleY(1); opacity: 1; }
            }
            .stitch-eq-bar {
              transform-origin: bottom center;
              animation: eqPulseStitch 1.1s ease-in-out infinite;
            }
          `
        }} />
      )}
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: THEME.colors.brandCoral,
            height: height * 0.7,
            transform: [{ scaleY: bar1 }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: THEME.colors.primary,
            height: height * 1.0,
            transform: [{ scaleY: bar2 }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: THEME.colors.tertiary,
            height: height * 0.55,
            transform: [{ scaleY: bar3 }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: THEME.colors.brandCoral,
            height: height * 0.85,
            transform: [{ scaleY: bar4 }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: THEME.colors.primary,
            height: height * 0.7,
            transform: [{ scaleY: bar5 }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 6,
  },
  bar: {
    width: 4,
    borderRadius: 9999,
  },
});
