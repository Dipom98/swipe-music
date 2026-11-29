import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import { Search, X, Play, ArrowLeft } from "lucide-react-native";
import { Track, searchTracks } from "../../services/youtube/innertube";
import { THEME } from "../../styles/theme";

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTrack: (track: Track) => void;
}

const QUICK_VIBE_CHIPS = [
  "All",
  "Dream Pop",
  "Synthwave",
  "Indie",
  "Lo-Fi Beats",
  "Pop Hits",
  "Hip Hop",
  "R&B",
];

function formatDuration(sec?: number): string {
  if (!sec) return "03:30";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  visible,
  onClose,
  onSelectTrack,
}) => {
  const [query, setQuery] = useState("");
  const [activeChip, setActiveChip] = useState("All");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Track[]>([]);
  const debounceTimerRef = React.useRef<any>(null);

  const performSearch = async (text: string) => {
    if (!text.trim() || text.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const tracks = await searchTracks(text.trim());
      setResults(tracks);
    } catch (e) {
      console.warn("Search failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (!text.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(text);
    }, 260);
  };

  const handleChipPress = (chip: string) => {
    setActiveChip(chip);
    if (chip === "All") {
      setQuery("");
      setResults([]);
    } else {
      setQuery(chip);
      performSearch(chip);
    }
  };

  const handleSelect = (item: Track) => {
    onSelectTrack(item);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <ArrowLeft size={20} color={THEME.colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Search Music</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Smart Search Input */}
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Search
              size={19}
              color={THEME.colors.outline}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.input}
              placeholder="Songs, artists, or vibes..."
              placeholderTextColor={THEME.colors.outline}
              value={query}
              onChangeText={handleQueryChange}
              onSubmitEditing={() => performSearch(query)}
              returnKeyType="search"
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setQuery("");
                  setResults([]);
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={18} color={THEME.colors.outline} />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Vibe Chips */}
          <View style={styles.chipsRow}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={QUICK_VIBE_CHIPS}
              keyExtractor={(item) => item}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
              renderItem={({ item }) => {
                const isSelected = activeChip === item;
                return (
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      isSelected && styles.chipActive,
                    ]}
                    onPress={() => handleChipPress(item)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>

        {/* Results List Section */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsLabel}>Trending & Recent</Text>
          <Text style={styles.resultsCount}>
            {loading ? "Searching..." : `${results.length} tracks`}
          </Text>
        </View>

        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={THEME.colors.brandCoral} />
            <Text style={styles.loadingText}>Finding best tracks...</Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.trackCard}
                onPress={() => handleSelect(item)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: item.thumbnail }}
                  style={styles.thumbnail}
                />
                <View style={styles.trackDetails}>
                  <Text style={styles.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.artist} numberOfLines={1}>
                    {item.artist}
                  </Text>
                </View>

                <View style={styles.trackRight}>
                  <Text style={styles.duration}>
                    {formatDuration(item.durationSec)}
                  </Text>
                  <View style={styles.playIconCircle}>
                    <Play
                      size={14}
                      color={THEME.colors.brandCoral}
                      fill={THEME.colors.brandCoral}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              query.length > 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    No matching tracks found for "{query}".
                  </Text>
                </View>
              ) : (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    Type a song, artist, or vibe above.
                  </Text>
                </View>
              )
            }
          />
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.surfaceLowest, // #0E0E14
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.colors.surfaceLow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.25)",
  },
  headerTitle: {
    color: THEME.colors.onSurface,
    fontSize: 18,
    fontWeight: "700",
  },
  searchSection: {
    paddingVertical: 8,
    gap: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surfaceLow, // #1B1B21
    borderRadius: THEME.radii.pill,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.3)",
  },
  input: {
    flex: 1,
    color: THEME.colors.onSurface,
    fontSize: 15,
  },
  chipsRow: {
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: THEME.radii.pill,
    backgroundColor: THEME.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.2)",
  },
  chipActive: {
    backgroundColor: THEME.colors.primaryContainer, // #FF5168
    borderColor: THEME.colors.brandCoral,
  },
  chipText: {
    color: THEME.colors.onSurfaceMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 8,
  },
  resultsLabel: {
    color: THEME.colors.outline,
    fontSize: 12,
    fontWeight: "600",
  },
  resultsCount: {
    color: THEME.colors.outline,
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 8,
  },
  trackCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surfaceLow, // #1B1B21
    padding: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.2)",
    gap: 12,
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: THEME.colors.surfaceHigh,
  },
  trackDetails: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: THEME.colors.onSurface,
    fontSize: 15,
    fontWeight: "600",
  },
  artist: {
    color: THEME.colors.outline,
    fontSize: 12,
  },
  trackRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  duration: {
    color: THEME.colors.outline,
    fontSize: 12,
  },
  playIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 59, 92, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  loaderContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    color: THEME.colors.outline,
    fontSize: 13,
  },
  emptyContainer: {
    paddingVertical: 50,
    alignItems: "center",
  },
  emptyText: {
    color: THEME.colors.outline,
    fontSize: 14,
  },
});
