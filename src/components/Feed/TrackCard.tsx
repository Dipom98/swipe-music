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
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Heart,
  ThumbsDown,
  Share2,
  Play,
  Pause,
  Music2,
  Radio,
  Mic2,
  Settings,
  Download,
  Check,
} from "lucide-react-native";
import { Track } from "../../services/youtube/innertube";
import { PlaybackState } from "../../services/player/audioManager";
import { LyricsView } from "./LyricsView";
import { offlineMusicService } from "../../services/storage/offlineMusicService";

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
}) => {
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
            toValue: 1.04,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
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
    <View style={styles.container}>
      {/* Background Album Art with Blur Effect */}
      <Image
        source={{ uri: track.thumbnail }}
        style={StyleSheet.absoluteFillObject}
        blurRadius={45}
      />

      {/* Dark Ambient Gradient */}
      <LinearGradient
        colors={[
          "rgba(0,0,0,0.4)",
          "rgba(0,0,0,0.6)",
          "rgba(0,0,0,0.95)",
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
              <ActivityIndicator size="large" color="#ffffff" />
            </View>
          ) : !playbackState.isPlaying && isActive ? (
            <View style={styles.playPauseOverlay}>
              <Play size={44} color="#ffffff" fill="#ffffff" />
            </View>
          ) : null}
        </TouchableOpacity>
      )}

      {/* Right Action Rail (TikTok / Reels style) */}
      <View style={styles.actionRail}>
        {/* Like Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onLike}>
          <View
            style={[
              styles.iconCircle,
              isLiked && { backgroundColor: "rgba(239, 68, 68, 0.25)" },
            ]}
          >
            <Heart
              size={26}
              color={isLiked ? "#ef4444" : "#ffffff"}
              fill={isLiked ? "#ef4444" : "transparent"}
            />
          </View>
          <Text style={styles.actionText}>{isLiked ? "Liked" : "Like"}</Text>
        </TouchableOpacity>

        {/* Skip / Dislike Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onDislike}>
          <View style={styles.iconCircle}>
            <ThumbsDown size={24} color="#ffffff" />
          </View>
          <Text style={styles.actionText}>Skip</Text>
        </TouchableOpacity>

        {/* Lyrics Toggle Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onToggleLyrics}>
          <View
            style={[
              styles.iconCircle,
              showLyrics && {
                backgroundColor: "rgba(56, 189, 248, 0.3)",
                borderColor: "#38bdf8",
                borderWidth: 1.5,
              },
            ]}
          >
            <Mic2 size={24} color={showLyrics ? "#38bdf8" : "#ffffff"} />
          </View>
          <Text
            style={[
              styles.actionText,
              showLyrics && { color: "#38bdf8", fontWeight: "700" },
            ]}
          >
            Lyrics
          </Text>
        </TouchableOpacity>

        {/* Download MP3 Button */}
        <TouchableOpacity style={styles.actionButton} onPress={handleDownload}>
          <View
            style={[
              styles.iconCircle,
              downloadComplete && {
                backgroundColor: "rgba(34, 197, 94, 0.25)",
                borderColor: "#22c55e",
                borderWidth: 1.5,
              },
            ]}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#38bdf8" />
            ) : downloadComplete ? (
              <Check size={22} color="#22c55e" />
            ) : (
              <Download size={21} color="#ffffff" />
            )}
          </View>
          <Text
            style={[
              styles.actionText,
              downloadComplete && { color: "#22c55e", fontWeight: "700" },
            ]}
          >
            {isDownloading
              ? "Saving..."
              : downloadComplete
              ? "Saved MP3"
              : "Download"}
          </Text>
        </TouchableOpacity>

        {/* Share Button */}
        <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
          <View style={styles.iconCircle}>
            <Share2 size={24} color="#ffffff" />
          </View>
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        {/* Settings Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onOpenSettings}>
          <View style={[styles.iconCircle, { backgroundColor: "rgba(255, 255, 255, 0.12)" }]}>
            <Settings size={23} color="#ffffff" />
          </View>
          <Text style={styles.actionText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Information Details */}
      <View style={styles.bottomInfoContainer}>
        {/* Genre Pill */}
        <View style={styles.genrePill}>
          <Music2 size={13} color="#a1a1aa" />
          <Text style={styles.genrePillText}>YouTube Music</Text>
        </View>

        {/* Title */}
        <Text style={styles.trackTitle} numberOfLines={2}>
          {track.title}
        </Text>

        {/* Artist */}
        <Text style={styles.trackArtist} numberOfLines={1}>
          {track.artist}
        </Text>

        {/* Hint text */}
        <Text style={styles.swipeHint}>Swipe up for next song</Text>
      </View>

      {/* Live Bottom Progress Bar */}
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
    backgroundColor: "#09090b",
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
    backgroundColor: "#18181b",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
    borderWidth: 5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  vinylGrooves: {
    width: "88%",
    height: "88%",
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#09090b",
  },
  vinylCenterArt: {
    width: "60%",
    height: "60%",
    borderRadius: 9999,
  },
  playPauseOverlay: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionRail: {
    position: "absolute",
    right: 10,
    bottom: 8,
    alignItems: "center",
    gap: 7,
    zIndex: 50,
  },
  actionButton: {
    alignItems: "center",
    gap: 2,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bottomInfoContainer: {
    position: "absolute",
    bottom: 24,
    left: 18,
    right: 80,
    gap: 4,
    zIndex: 20,
  },
  genrePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  genrePillText: {
    color: "#e4e4e7",
    fontSize: 11,
    fontWeight: "500",
  },
  trackTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  trackArtist: {
    color: "#d4d4d8",
    fontSize: 15,
    fontWeight: "500",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  swipeHint: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 11,
    marginTop: 4,
  },
  progressBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    zIndex: 30,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#38bdf8",
    shadowColor: "#38bdf8",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
});
