import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from "react-native";
import {
  Play,
  Sparkles,
  Radio,
  Sliders,
  RotateCcw,
  Compass,
} from "lucide-react-native";
import { Track } from "../../services/youtube/innertube";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export interface StoredSession {
  hasVisitedBefore: boolean;
  lastTrack?: Track;
  lastPositionMs?: number;
}

interface WelcomeModalProps {
  visible: boolean;
  isFirstTime: boolean;
  lastTrack?: Track;
  lastPositionMs?: number;
  onResume: (track: Track, positionMs: number) => void;
  onStartFresh: () => void;
}

function formatTime(ms: number = 0): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  visible,
  isFirstTime,
  lastTrack,
  lastPositionMs = 0,
  onResume,
  onStartFresh,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onStartFresh}
    >
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          {isFirstTime ? (
            // First-Time User Welcome Screen
            <View style={styles.content}>
              <View style={styles.badgeRow}>
                <View style={styles.iconCircle}>
                  <Sparkles size={24} color="#38bdf8" />
                </View>
              </View>

              <Text style={styles.title}>Welcome to Swipe Music</Text>
              <Text style={styles.subtitle}>
                Experience music like TikTok and Reels. Swipe vertically to discover songs tailored to your taste in real time.
              </Text>

              {/* Feature Highlights */}
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Radio size={18} color="#38bdf8" />
                  <Text style={styles.featureText}>
                    <Text style={styles.featureBold}>AI Taste Learning:</Text> Skips adapt your feed; listens queue similar vibes.
                  </Text>
                </View>

                <View style={styles.featureItem}>
                  <Sliders size={18} color="#818cf8" />
                  <Text style={styles.featureText}>
                    <Text style={styles.featureBold}>Mood Equalizer:</Text> Real-time Bass Boost, Vocal, and Chill presets.
                  </Text>
                </View>

                <View style={styles.featureItem}>
                  <Compass size={18} color="#f59e0b" />
                  <Text style={styles.featureText}>
                    <Text style={styles.featureBold}>Vibe vs Explore:</Text> Toggle between your personal vibe and random discoveries.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={onStartFresh}
                activeOpacity={0.85}
              >
                <Play size={18} color="#ffffff" fill="#ffffff" />
                <Text style={styles.primaryButtonText}>Start Listening Now</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Returning User Resume Screen
            <View style={styles.content}>
              <View style={styles.badgeRow}>
                <View style={styles.iconCircle}>
                  <RotateCcw size={24} color="#38bdf8" />
                </View>
              </View>

              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Would you like to pick up right where you left off?
              </Text>

              {lastTrack && (
                <View style={styles.trackResumeCard}>
                  <Image
                    source={{ uri: lastTrack.thumbnail }}
                    style={styles.resumeThumb}
                  />
                  <View style={styles.resumeMeta}>
                    <Text style={styles.resumeTitle} numberOfLines={1}>
                      {lastTrack.title}
                    </Text>
                    <Text style={styles.resumeArtist} numberOfLines={1}>
                      {lastTrack.artist}
                    </Text>
                    <Text style={styles.resumeTimestamp}>
                      Paused at {formatTime(lastPositionMs)}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.actionButtonsRow}>
                {lastTrack && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => onResume(lastTrack, lastPositionMs)}
                    activeOpacity={0.85}
                  >
                    <Play size={16} color="#ffffff" fill="#ffffff" />
                    <Text style={styles.primaryButtonText}>Resume Song</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.secondaryButton,
                    !lastTrack && styles.primaryButton,
                  ]}
                  onPress={onStartFresh}
                  activeOpacity={0.85}
                >
                  <Text
                    style={
                      lastTrack
                        ? styles.secondaryButtonText
                        : styles.primaryButtonText
                    }
                  >
                    Start Fresh Feed
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  dialog: {
    width: Math.min(SCREEN_WIDTH - 48, 420),
    backgroundColor: "#18181b",
    borderRadius: 24,
    padding: 26,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.7,
    shadowRadius: 28,
    elevation: 20,
  },
  content: {
    gap: 16,
    alignItems: "center",
  },
  badgeRow: {
    marginBottom: 4,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
  },
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  subtitle: {
    color: "#a1a1aa",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  featuresList: {
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    color: "#d4d4d8",
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  featureBold: {
    color: "#ffffff",
    fontWeight: "700",
  },
  trackResumeCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  resumeThumb: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: "#27272a",
  },
  resumeMeta: {
    flex: 1,
    gap: 2,
  },
  resumeTitle: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  resumeArtist: {
    color: "#a1a1aa",
    fontSize: 12,
  },
  resumeTimestamp: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  actionButtonsRow: {
    width: "100%",
    gap: 10,
    marginTop: 6,
  },
  primaryButton: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#2563eb",
    paddingVertical: 13,
    borderRadius: 14,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryButton: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  secondaryButtonText: {
    color: "#d4d4d8",
    fontSize: 13,
    fontWeight: "600",
  },
});
