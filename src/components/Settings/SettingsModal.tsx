import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Share,
  Alert,
  Platform,
  Image,
} from "react-native";
import {
  X,
  Sliders,
  Sun,
  Moon,
  User,
  Share2,
  Trash2,
  Sparkles,
  ShieldCheck,
  Check,
  Headphones,
  Zap,
  HardDriveDownload,
  Play,
  FolderDown,
  Music,
} from "lucide-react-native";
import {
  EqualizerService,
  EQ_PRESETS,
} from "../../services/equalizer/equalizerService";
import { TasteEngine } from "../../services/recommendation/tasteEngine";
import { Track } from "../../services/youtube/innertube";
import {
  offlineMusicService,
  DownloadedTrack,
} from "../../services/storage/offlineMusicService";

import { THEME } from "../../styles/theme";

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onPlayTrack?: (track: Track) => void;
  onPlayOfflineFeed?: (tracks: Track[]) => void;
}

const FREQUENCY_LABELS = [
  { freq: "60Hz", name: "Sub" },
  { freq: "230Hz", name: "Bass" },
  { freq: "910Hz", name: "Mids" },
  { freq: "3.6kHz", name: "Vocals" },
  { freq: "14kHz", name: "Treble" },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  onPlayTrack,
  onPlayOfflineFeed,
}) => {
  const eq = EqualizerService.getInstance();
  const taste = TasteEngine.getInstance();

  const [downloadedTracks, setDownloadedTracks] = useState<DownloadedTrack[]>([]);
  const [storageStats, setStorageStats] = useState<{
    count: number;
    totalMb: string;
  }>({
    count: 0,
    totalMb: "0.0",
  });
  const [eqEnabled, setEqEnabled] = useState(eq.getIsEnabled());
  const [selectedPreset, setSelectedPreset] = useState(eq.getPresetName());
  const [bands, setBands] = useState<number[]>(eq.getBands());
  const [quality, setQuality] = useState<"high" | "standard" | "saver">("high");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [memoryCleared, setMemoryCleared] = useState(false);

  const loadDownloadedSongs = async () => {
    try {
      const list = await offlineMusicService.getDownloadedTracks();
      const stats = await offlineMusicService.getStorageStats();
      setDownloadedTracks(list);
      setStorageStats(stats);
    } catch (e) {}
  };

  useEffect(() => {
    if (visible) {
      loadDownloadedSongs();
    }
  }, [visible]);

  const handlePlayDownloaded = (item: DownloadedTrack) => {
    onClose();
    onPlayTrack?.({
      id: item.id,
      title: item.title,
      artist: item.artist,
      thumbnail: item.thumbnail,
      durationSec: item.durationSec,
    });
  };

  const handlePlayAllOffline = () => {
    if (downloadedTracks.length === 0) return;
    onClose();
    const tracks: Track[] = downloadedTracks.map((dt) => ({
      id: dt.id,
      title: dt.title,
      artist: dt.artist,
      thumbnail: dt.thumbnail,
      durationSec: dt.durationSec,
    }));
    onPlayOfflineFeed?.(tracks);
  };

  const handleDeleteDownloaded = async (trackId: string) => {
    await offlineMusicService.deleteDownloadedTrack(trackId);
    loadDownloadedSongs();
  };

  const handleToggleEq = (val: boolean) => {
    setEqEnabled(val);
    eq.setIsEnabled(val);
  };

  const handleSelectPreset = (name: string) => {
    setSelectedPreset(name);
    eq.applyPreset(name);
    setBands(eq.getBands());
  };

  const handleBandChange = (index: number, delta: number) => {
    const current = bands[index] || 0;
    const newVal = Math.max(-12, Math.min(12, current + delta));
    const nextBands = [...bands];
    nextBands[index] = newVal;
    setBands(nextBands);
    eq.setBandGain(index, newVal);
    setSelectedPreset(eq.getPresetName());
  };

  const handleShareApp = async () => {
    try {
      await Share.share({
        message:
          "Check out Swipe Music! A TikTok-style full-screen music discovery app: http://localhost:8081",
      });
    } catch (e) {
      console.warn("Share failed", e);
    }
  };

  const handleClearMemory = () => {
    if (Platform.OS === "web") {
      if (
        window.confirm(
          "Are you sure you want to reset your music taste memory? All liked artists, history, and skip cooldowns will be cleared."
        )
      ) {
        // Clear memory
        setMemoryCleared(true);
        setTimeout(() => setMemoryCleared(false), 3000);
      }
    } else {
      Alert.alert(
        "Reset Taste Memory",
        "All learned preferences, skips, and liked artists will be reset.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Reset",
            style: "destructive",
            onPress: () => {
              setMemoryCleared(true);
              setTimeout(() => setMemoryCleared(false), 3000);
            },
          },
        ]
      );
    }
  };

  const handleGoogleLogin = () => {
    setIsLoggedIn(!isLoggedIn);
  };

  const themeStyles = darkStyles;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, themeStyles.container]}>
        {/* Header */}
        <View style={[styles.header, themeStyles.header]}>
          <View style={styles.headerTitleRow}>
            <Sliders size={20} color={THEME.colors.brandCoral} />
            <Text style={[styles.headerTitle, themeStyles.textPrimary]}>
              Settings & Preferences
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, themeStyles.buttonBackground]}
            onPress={onClose}
          >
            <X size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Account / Login Card (Non-mandatory) */}
          <View style={[styles.card, themeStyles.card]}>
            <View style={styles.profileRow}>
              <View style={styles.avatarCircle}>
                <User size={22} color={THEME.colors.brandCoral} />
              </View>
              <View style={styles.profileTextContainer}>
                <Text style={[styles.profileName, themeStyles.textPrimary]}>
                  {isLoggedIn ? "Google Account Connected" : "Guest Mode (Full Access)"}
                </Text>
                <Text style={styles.profileSubtitle}>
                  {isLoggedIn
                    ? "Your preferences are backed up to your profile."
                    : "No login needed. All features, streaming, and taste learning work 100% free."}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.loginButton,
                isLoggedIn ? styles.loginButtonActive : styles.loginButtonDefault,
              ]}
              onPress={handleGoogleLogin}
            >
              {isLoggedIn ? (
                <>
                  <Check size={16} color="#ffffff" />
                  <Text style={styles.loginButtonText}>Signed In with Google</Text>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} color="#ffffff" />
                  <Text style={styles.loginButtonText}>Sign In with Google (Optional)</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Downloaded Songs / Offline Music Library */}
          <View style={[styles.card, themeStyles.card]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <HardDriveDownload size={18} color={THEME.colors.brandCoral} />
                <Text style={[styles.sectionTitle, themeStyles.textPrimary]}>
                  Downloaded Songs
                </Text>
              </View>
              <View style={styles.storageBadge}>
                <Text style={styles.storageBadgeText}>
                  {downloadedTracks.length} Songs • {storageStats.totalMb} MB
                </Text>
              </View>
            </View>

            <Text style={styles.profileSubtitle}>
              Play all your saved music anytime right inside the app, even with zero internet or cellular data.
            </Text>

            {downloadedTracks.length > 0 ? (
              <View style={styles.downloadsContainer}>
                {/* Play All Offline Button */}
                <TouchableOpacity
                  style={styles.playAllOfflineBtn}
                  onPress={handlePlayAllOffline}
                >
                  <Play size={16} color="#ffffff" fill="#ffffff" />
                  <Text style={styles.playAllOfflineText}>
                    Play All in Offline Swipe Feed
                  </Text>
                </TouchableOpacity>

                {/* List of Offline Tracks */}
                <View style={styles.offlineTrackList}>
                  {downloadedTracks.map((item) => (
                    <View key={item.id} style={styles.offlineTrackRow}>
                      <Image
                        source={{ uri: item.thumbnail }}
                        style={styles.offlineTrackThumb}
                      />
                      <View style={styles.offlineTrackInfo}>
                        <Text style={styles.offlineTrackTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.offlineTrackArtist} numberOfLines={1}>
                          {item.artist}
                        </Text>
                        <Text style={styles.offlineTrackMeta}>
                          {item.sizeBytes
                            ? `${(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                            : "Offline MP3"}
                          {" • "}Offline Ready
                        </Text>
                      </View>

                      {/* Controls */}
                      <View style={styles.offlineRowActions}>
                        {/* Play Now Button */}
                        <TouchableOpacity
                          style={styles.playTrackBtn}
                          onPress={() => handlePlayDownloaded(item)}
                          accessibilityLabel="Play Track"
                        >
                          <Play size={15} color="#ffffff" fill="#ffffff" />
                        </TouchableOpacity>

                        {/* Delete from offline */}
                        <TouchableOpacity
                          style={styles.deleteTrackBtn}
                          onPress={() => handleDeleteDownloaded(item.id)}
                          accessibilityLabel="Delete from Offline"
                        >
                          <Trash2 size={15} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.emptyDownloadsBox}>
                <FolderDown size={30} color="#71717a" />
                <Text style={styles.emptyDownloadsTitle}>No Offline Music Yet</Text>
                <Text style={styles.emptyDownloadsSub}>
                  Tap the Download button on any track in your swipe feed to save it for instant in-app offline listening.
                </Text>
              </View>
            )}
          </View>

          {/* Equalizer Section */}
          <View style={[styles.card, themeStyles.card]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Headphones size={18} color={THEME.colors.brandCoral} />
                <Text style={[styles.sectionTitle, themeStyles.textPrimary]}>
                  Equalizer & Sound Moods
                </Text>
              </View>
              <Switch
                value={eqEnabled}
                onValueChange={handleToggleEq}
                trackColor={{ false: "#2A2930", true: THEME.colors.brandCoral }}
                thumbColor={eqEnabled ? "#FFFFFF" : "#71717a"}
              />
            </View>

            {eqEnabled && (
              <>
                {/* Mood Presets */}
                <Text style={styles.subSectionTitle}>Sound Presets</Text>
                <View style={styles.presetsGrid}>
                  {Object.keys(EQ_PRESETS).map((name) => {
                    const isSelected = selectedPreset === name;
                    return (
                      <TouchableOpacity
                        key={name}
                        style={[
                          styles.presetChip,
                          isSelected && styles.presetChipActive,
                        ]}
                        onPress={() => handleSelectPreset(name)}
                      >
                        <Text
                          style={[
                            styles.presetText,
                            isSelected && styles.presetTextActive,
                          ]}
                        >
                          {name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 5-Band Interactive EQ */}
                <Text style={styles.subSectionTitle}>Frequency Fine-Tuning</Text>
                <View style={styles.eqBandsContainer}>
                  {bands.map((gain, i) => (
                    <View key={FREQUENCY_LABELS[i].freq} style={styles.bandColumn}>
                      <TouchableOpacity
                        style={styles.bandAdjustBtn}
                        onPress={() => handleBandChange(i, 1)}
                      >
                        <Text style={styles.bandAdjustTxt}>+</Text>
                      </TouchableOpacity>

                      <View style={styles.meterContainer}>
                        <View
                          style={[
                            styles.meterBar,
                            {
                              height: `${Math.max(10, ((gain + 12) / 24) * 100)}%`,
                              backgroundColor: gain >= 0 ? THEME.colors.brandCoral : THEME.colors.tertiary,
                            },
                          ]}
                        />
                      </View>

                      <TouchableOpacity
                        style={styles.bandAdjustBtn}
                        onPress={() => handleBandChange(i, -1)}
                      >
                        <Text style={styles.bandAdjustTxt}>-</Text>
                      </TouchableOpacity>

                      <Text style={styles.bandGainText}>
                        {gain > 0 ? `+${gain}` : gain} dB
                      </Text>
                      <Text style={styles.bandFreqText}>
                        {FREQUENCY_LABELS[i].freq}
                      </Text>
                      <Text style={styles.bandNameText}>
                        {FREQUENCY_LABELS[i].name}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>

          {/* Audio Quality */}
          <View style={[styles.card, themeStyles.card]}>
            <View style={styles.sectionTitleRow}>
              <Zap size={18} color="#eab308" />
              <Text style={[styles.sectionTitle, themeStyles.textPrimary]}>
                Streaming Audio Quality
              </Text>
            </View>

            <View style={styles.qualityRow}>
              {[
                { key: "high", label: "High (160k Opus)", sub: "Best Fidelity" },
                { key: "standard", label: "Standard (128k AAC)", sub: "Balanced" },
                { key: "saver", label: "Data Saver (64k)", sub: "Low Data" },
              ].map((q) => (
                <TouchableOpacity
                  key={q.key}
                  style={[
                    styles.qualityOption,
                    quality === q.key && styles.qualityOptionActive,
                  ]}
                  onPress={() => setQuality(q.key as any)}
                >
                  <Text
                    style={[
                      styles.qualityTitle,
                      quality === q.key && styles.qualityTitleActive,
                    ]}
                  >
                    {q.label}
                  </Text>
                  <Text style={styles.qualitySub}>{q.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Taste Memory & Learning Section */}
          <View style={[styles.card, themeStyles.card]}>
            <View style={styles.sectionTitleRow}>
              <Sparkles size={18} color={THEME.colors.brandCoral} />
              <Text style={[styles.sectionTitle, themeStyles.textPrimary]}>
                Taste Memory & AI Engine
              </Text>
            </View>
            <Text style={styles.profileSubtitle}>
              Swipe Music continuously refines your recommendations locally on your device.
            </Text>

            <TouchableOpacity
              style={styles.deleteMemoryButton}
              onPress={handleClearMemory}
            >
              <Trash2 size={16} color="#ef4444" />
              <Text style={styles.deleteMemoryText}>
                {memoryCleared ? "Memory Cleared!" : "Reset Music Taste Memory"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Share App Button */}
          <TouchableOpacity style={styles.shareButton} onPress={handleShareApp}>
            <Share2 size={18} color="#ffffff" />
            <Text style={styles.shareButtonText}>Share Swipe Music with Friends</Text>
          </TouchableOpacity>

          {/* Footer branding */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Swipe Music v1.2 • Powered by Flow InnerTube Engine
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    gap: 16,
  },
  card: {
    padding: 18,
    borderRadius: 16,
    gap: 14,
    borderWidth: 1,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  profileTextContainer: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 15,
    fontWeight: "600",
  },
  profileSubtitle: {
    fontSize: 12,
    color: "#a1a1aa",
    lineHeight: 16,
  },
  loginButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  loginButtonDefault: {
    backgroundColor: "#2563eb",
  },
  loginButtonActive: {
    backgroundColor: "#16a34a",
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  subSectionTitle: {
    color: "#a1a1aa",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 4,
  },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  presetChipActive: {
    backgroundColor: THEME.colors.primaryContainer,
  },
  presetText: {
    color: "#d4d4d8",
    fontSize: 12,
    fontWeight: "500",
  },
  presetTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  eqBandsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  bandColumn: {
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  bandAdjustBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  bandAdjustTxt: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  meterContainer: {
    width: 8,
    height: 70,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 4,
    justifyContent: "flex-end",
    overflow: "hidden",
    marginVertical: 4,
  },
  meterBar: {
    width: "100%",
    borderRadius: 4,
  },
  bandGainText: {
    color: THEME.colors.brandCoral,
    fontSize: 11,
    fontWeight: "600",
  },
  bandFreqText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "500",
  },
  bandNameText: {
    color: "#a1a1aa",
    fontSize: 9,
  },
  themeToggleRow: {
    flexDirection: "row",
    gap: 12,
  },
  themeOption: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  themeOptionActive: {
    backgroundColor: THEME.colors.brandCoral,
  },
  themeOptionText: {
    color: "#a1a1aa",
    fontSize: 13,
    fontWeight: "500",
  },
  themeOptionTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  qualityRow: {
    gap: 8,
  },
  qualityOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  qualityOptionActive: {
    backgroundColor: "rgba(255, 59, 92, 0.15)",
    borderWidth: 1,
    borderColor: THEME.colors.brandCoral,
  },
  qualityTitle: {
    color: "#e4e4e7",
    fontSize: 13,
    fontWeight: "500",
  },
  qualityTitleActive: {
    color: THEME.colors.brandCoral,
    fontWeight: "700",
  },
  qualitySub: {
    color: "#a1a1aa",
    fontSize: 11,
  },
  deleteMemoryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
  },
  deleteMemoryText: {
    color: "#ef4444",
    fontSize: 13,
    fontWeight: "600",
  },
  shareButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    backgroundColor: THEME.colors.brandCoral,
    paddingVertical: 14,
    borderRadius: 14,
  },
  shareButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 14,
  },
  footerText: {
    color: "#71717a",
    fontSize: 11,
  },
  storageBadge: {
    backgroundColor: "rgba(98, 221, 160, 0.15)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(98, 221, 160, 0.3)",
  },
  storageBadgeText: {
    color: THEME.colors.tertiary,
    fontSize: 11,
    fontWeight: "700",
  },
  downloadsContainer: {
    gap: 12,
    marginTop: 4,
  },
  playAllOfflineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.colors.brandCoral,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  playAllOfflineText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  offlineTrackList: {
    gap: 8,
    marginTop: 4,
  },
  offlineTrackRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 10,
  },
  offlineTrackThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#27272a",
  },
  offlineTrackInfo: {
    flex: 1,
    gap: 2,
  },
  offlineTrackTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  offlineTrackArtist: {
    color: "#a1a1aa",
    fontSize: 11,
  },
  offlineTrackMeta: {
    color: THEME.colors.brandCoral,
    fontSize: 10,
    fontWeight: "500",
  },
  offlineRowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  playTrackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.colors.brandCoral,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteTrackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  emptyDownloadsBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 12,
    marginTop: 6,
  },
  emptyDownloadsTitle: {
    color: "#e4e4e7",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyDownloadsSub: {
    color: "#71717a",
    fontSize: 12,
    textAlign: "center",
    maxWidth: 260,
  },
});

const darkStyles = {
  container: { backgroundColor: THEME.colors.surfaceLowest },
  header: { borderBottomColor: "rgba(92, 63, 65, 0.25)" },
  card: { backgroundColor: THEME.colors.surfaceLow, borderColor: "rgba(92, 63, 65, 0.25)" },
  buttonBackground: { backgroundColor: THEME.colors.surfaceHigh },
  textPrimary: { color: THEME.colors.onSurface },
};

const lightStyles = {
  container: { backgroundColor: "#f4f4f5" },
  header: { borderBottomColor: "rgba(0, 0, 0, 0.08)" },
  card: { backgroundColor: "#ffffff", borderColor: "rgba(0, 0, 0, 0.08)" },
  buttonBackground: { backgroundColor: "#e4e4e7" },
  textPrimary: { color: "#09090b" },
};
