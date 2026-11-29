import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  Easing,
  ActivityIndicator,
  Share,
  Platform,
  PanResponder,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Heart,
  SkipForward,
  Share2,
  Play,
  Pause,
  Music2,
  Mic2,
  Settings,
  Download,
  Check,
  ChevronUp,
  Activity,
} from "lucide-react-native";
import { Track } from "../../services/youtube/innertube";
import { PlaybackState } from "../../services/player/audioManager";
import { LyricsView } from "./LyricsView";
import { offlineMusicService } from "../../services/storage/offlineMusicService";
import { THEME } from "../../styles/theme";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface TrackCardProps {
  track: Track;
  isActive: boolean;
  playbackState: PlaybackState;
  isLiked: boolean;
  showLyrics: boolean;
  onTogglePlay: () => void;
  onLike: () => void;
  onDislike: () => void;
  onToggleLyrics: () => void;
  onOpenSettings: () => void;
  onSeek: (positionMs: number) => void;
  onSwipeNext?: () => void;
  onSwipePrev?: () => void;
}

function formatTime(ms: number = 0): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  isActive,
  playbackState,
  isLiked,
  showLyrics,
  onTogglePlay,
  onLike,
  onDislike,
  onToggleLyrics,
  onOpenSettings,
  onSeek,
  onSwipeNext,
  onSwipePrev,
}) => {
  // Swipe gesture responder
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dy) > 20 &&
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
        );
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -25) {
          onSwipeNext?.();
        } else if (gestureState.dy > 25) {
          onSwipePrev?.();
        }
      },
    })
  ).current;

  // Vinyl spinning rotation
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (isActive && playbackState.isPlaying) {
      loop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 12000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      loop.start();
    } else {
      spinAnim.stopAnimation();
    }
    return () => {
      loop?.stop();
    };
  }, [isActive, playbackState.isPlaying]);

  // Subtle pulsing glow when playing
  useEffect(() => {
    let pulse: Animated.CompositeAnimation | null = null;
    if (isActive && playbackState.isPlaying) {
      pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.03,
            duration: 1600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1600,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
    } else {
      pulseAnim.setValue(1);
    }
    return () => {
      pulse?.stop();
    };
  }, [isActive, playbackState.isPlaying]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadComplete, setDownloadComplete] = useState(false);

  useEffect(() => {
    offlineMusicService.isTrackDownloaded(track.id).then((downloaded) => {
      if (downloaded) {
        setDownloadComplete(true);
      }
    });
  }, [track.id]);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    const success = await offlineMusicService.downloadAndSaveTrack(track);
    setIsDownloading(false);
    if (success) {
      setDownloadComplete(true);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Listen to "${track.title}" by ${track.artist} on Swipe Music! https://music.youtube.com/watch?v=${track.id}`,
      });
    } catch (e) {
      console.warn("Share failed", e);
    }
  };

  const progressPercent =
    playbackState.durationMs > 0
      ? (playbackState.positionMs / playbackState.durationMs) * 100
      : 0;

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      {/* Background Album Art with Stitch radial vignette */}
      <Image
        source={{ uri: track.thumbnail }}
        style={StyleSheet.absoluteFillObject}
        blurRadius={48}
      />

      {/* Dark Ambient Gradients from Stitch */}
      <LinearGradient
        colors={[
          "rgba(14, 14, 20, 0.75)",
          "rgba(19, 19, 25, 0.6)",
          "rgba(14, 14, 20, 0.94)",
        ]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Center Area (Lyrics OR Spinning Vinyl Disc) */}
      {showLyrics ? (
        <View style={styles.centerLyricsArea}>
          <LyricsView
            trackId={track.id}
            title={track.title}
            artist={track.artist}
            durationSec={track.durationSec}
            positionMs={playbackState.positionMs}
            onSeek={onSeek}
          />
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onTogglePlay}
          style={styles.centerArea}
        >
          <Animated.View
            style={[
              styles.vinylContainer,
              {
                transform: [{ rotate: spin }, { scale: pulseAnim }],
              },
            ]}
          >
            {/* Vinyl Grooves */}
            <View style={styles.vinylGrooves}>
              <Image
                source={{ uri: track.thumbnail }}
                style={styles.vinylCenterArt}
              />
            </View>
          </Animated.View>

          {/* Play/Pause/Buffer Indicator Overlay */}
          {playbackState.isBuffering ? (
            <View style={styles.playPauseOverlay}>
              <ActivityIndicator size="large" color={THEME.colors.brandCoral} />
            </View>
          ) : !playbackState.isPlaying && isActive ? (
            <View style={styles.playPauseOverlay}>
              <Play size={42} color="#FFFFFF" fill="#FFFFFF" />
            </View>
          ) : null}
        </TouchableOpacity>
      )}

      {/* Right Action Rail (Stitch Reels/TikTok Style) */}
      <View style={styles.actionRail}>
        {/* Like Button */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              isLiked && styles.actionButtonActiveLike,
            ]}
            onPress={onLike}
            activeOpacity={0.8}
          >
            <Heart
              size={22}
              color={isLiked ? THEME.colors.brandCoral : "#FFFFFF"}
              fill={isLiked ? THEME.colors.brandCoral : "transparent"}
            />
          </TouchableOpacity>
          <Text
            style={[
              styles.actionLabel,
              isLiked && { color: THEME.colors.brandCoral },
            ]}
          >
            {isLiked ? "Liked" : "Like"}
          </Text>
        </View>

        {/* Skip / Next Track Button */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onDislike}
            activeOpacity={0.8}
          >
            <SkipForward size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Skip</Text>
        </View>

        {/* Share Button */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleShare}
            activeOpacity={0.8}
          >
            <Share2 size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Share</Text>
        </View>

        {/* Download / Save MP3 Button */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              downloadComplete && styles.actionButtonActiveSuccess,
            ]}
            onPress={handleDownload}
            activeOpacity={0.8}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color={THEME.colors.brandCoral} />
            ) : downloadComplete ? (
              <Check size={20} color={THEME.colors.tertiary} />
            ) : (
              <Download size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
          <Text style={styles.actionLabel}>
            {downloadComplete ? "Saved" : "Save"}
          </Text>
        </View>

        {/* Lyrics Toggle Button */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              showLyrics && styles.actionButtonActiveLyrics,
            ]}
            onPress={onToggleLyrics}
            activeOpacity={0.8}
          >
            <Mic2
              size={20}
              color={showLyrics ? THEME.colors.brandCoral : "#FFFFFF"}
            />
          </TouchableOpacity>
          <Text
            style={[
              styles.actionLabel,
              showLyrics && { color: THEME.colors.brandCoral },
            ]}
          >
            Lyrics
          </Text>
        </View>

        {/* Settings Button placed at bottom of rail */}
        <View style={styles.actionItem}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onOpenSettings}
            activeOpacity={0.8}
          >
            <Settings size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Settings</Text>
        </View>
      </View>

      {/* Bottom Information Details (Stitch Layout) */}
      <View style={styles.bottomInfoContainer}>
        {/* Subtle Match Reason Badge */}
        <View style={styles.matchReasonPill}>
          <Activity size={13} color={THEME.colors.tertiary} />
          <Text style={styles.matchReasonText}>Matched to your vibe</Text>
        </View>

        {/* Track Title */}
        <Text style={styles.trackTitle} numberOfLines={2}>
          {track.title}
        </Text>

        {/* Artist */}
        <Text style={styles.trackArtist} numberOfLines={1}>
          {track.artist}
        </Text>

        {/* Time Progress & Swipe Hint */}
        <View style={styles.timeAndHintRow}>
          <Text style={styles.timeText}>
            {formatTime(playbackState.positionMs)} /{" "}
            {formatTime(playbackState.durationMs || (track.durationSec || 180) * 1000)}
          </Text>
          <TouchableOpacity
            style={styles.swipeHintBadge}
            onPress={onSwipeNext}
            activeOpacity={0.7}
          >
            <Text style={styles.swipeHintText}>Swipe up for next</Text>
            <ChevronUp size={14} color="rgba(228, 225, 234, 0.7)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Stitch Coral Bottom Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${Math.max(1, Math.min(100, progressPercent))}%` },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: THEME.colors.surfaceLowest, // #0E0E14
    position: "relative",
    justifyContent: "space-between",
  },
  centerArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  centerLyricsArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 5,
  },
  vinylContainer: {
    width: SCREEN_WIDTH * 0.72,
    height: SCREEN_WIDTH * 0.72,
    borderRadius: (SCREEN_WIDTH * 0.72) / 2,
    backgroundColor: THEME.colors.surfaceLow, // #1B1B21
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.7,
    shadowRadius: 24,
    elevation: 15,
    borderWidth: 4,
    borderColor: "rgba(92, 63, 65, 0.35)",
  },
  vinylGrooves: {
    width: "88%",
    height: "88%",
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: THEME.colors.surfaceLowest,
  },
  vinylCenterArt: {
    width: "60%",
    height: "60%",
    borderRadius: 9999,
  },
  playPauseOverlay: {
    position: "absolute",
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "rgba(14, 14, 20, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionRail: {
    position: "absolute",
    right: 12,
    bottom: 24,
    alignItems: "center",
    gap: 12,
    zIndex: 50,
  },
  actionItem: {
    alignItems: "center",
    gap: 3,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(42, 41, 48, 0.8)", // bg-dark-surface-container-high/80
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionButtonActiveLike: {
    backgroundColor: "rgba(255, 59, 92, 0.2)",
    borderColor: THEME.colors.brandCoral,
  },
  actionButtonActiveSuccess: {
    backgroundColor: "rgba(98, 221, 160, 0.18)",
    borderColor: THEME.colors.tertiary,
  },
  actionButtonActiveLyrics: {
    backgroundColor: "rgba(255, 59, 92, 0.2)",
    borderColor: THEME.colors.brandCoral,
  },
  actionLabel: {
    color: THEME.colors.onSurfaceMuted,
    fontSize: 11,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bottomInfoContainer: {
    position: "absolute",
    bottom: 24,
    left: 20,
    right: 76,
    gap: 6,
    zIndex: 20,
  },
  matchReasonPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(42, 41, 48, 0.8)",
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.pill,
  },
  matchReasonText: {
    color: THEME.colors.onSurfaceMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  trackTitle: {
    color: THEME.colors.onSurface,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  trackArtist: {
    color: THEME.colors.outline,
    fontSize: 15,
    fontWeight: "500",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  timeAndHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  timeText: {
    color: "rgba(228, 225, 234, 0.75)",
    fontSize: 12,
    fontWeight: "500",
  },
  swipeHintBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  swipeHintText: {
    color: "rgba(228, 225, 234, 0.75)",
    fontSize: 11,
    fontWeight: "500",
  },
  progressBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: THEME.colors.surfaceHigh, // #2A2930
    zIndex: 30,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: THEME.colors.brandCoral, // #FF3B5C
    shadowColor: THEME.colors.brandCoral,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
});
