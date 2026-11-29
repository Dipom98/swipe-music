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
import { Search, X, Music, Sparkles } from "lucide-react-native";
import { Track, searchTracks } from "../../services/youtube/innertube";

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTrack: (track: Track) => void;
}

const GENRE_CHIPS = [
  "Pop Hits",
  "Hip Hop",
  "R&B",
  "Lo-Fi Beats",
  "EDM / Dance",
  "Rock Classics",
  "Latin Hits",
  "Indie Pop",
];

export const SearchModal: React.FC<SearchModalProps> = ({
  visible,
  onClose,
  onSelectTrack,
}) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Track[]>([]);
  const debounceTimerRef = React.useRef<any>(null);

  const performSearch = async (text: string) => {
    if (!text.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const tracks = await searchTracks(text.trim());
    setResults(tracks);
    setLoading(false);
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
    setQuery(chip);
    performSearch(chip);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.searchBar}>
            <Search size={20} color="#a1a1aa" />
            <TextInput
              style={styles.input}
              placeholder="Search songs, artists, or genres..."
              placeholderTextColor="#71717a"
              value={query}
              onChangeText={handleQueryChange}
              onSubmitEditing={() => performSearch(query)}
              returnKeyType="search"
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")}>
                <X size={18} color="#a1a1aa" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Genre Chips */}
        {results.length === 0 && !loading && (
          <View style={styles.chipsSection}>
            <View style={styles.sectionHeader}>
              <Sparkles size={16} color="#60a5fa" />
              <Text style={styles.sectionTitle}>Popular Genres</Text>
            </View>
            <View style={styles.chipsRow}>
              {GENRE_CHIPS.map((chip) => (
                <TouchableOpacity
                  key={chip}
                  style={styles.chip}
                  onPress={() => handleChipPress(chip)}
                >
                  <Text style={styles.chipText}>{chip}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Loading Indicator */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#ffffff" />
            <Text style={styles.loadingText}>Searching YouTube Music...</Text>
          </View>
        )}

        {/* Results List */}
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.resultsList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.resultItem}
              onPress={() => {
                onSelectTrack(item);
                onClose();
              }}
            >
              <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.itemArtist} numberOfLines={1}>
                  {item.artist}
                </Text>
              </View>
              <Music size={18} color="#71717a" />
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#09090b",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18181b",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  input: {
    flex: 1,
    color: "#ffffff",
    fontSize: 15,
  },
  cancelButton: {
    paddingVertical: 6,
  },
  cancelText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "500",
  },
  chipsSection: {
    padding: 20,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    color: "#e4e4e7",
    fontSize: 15,
    fontWeight: "600",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  chip: {
    backgroundColor: "#27272a",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  chipText: {
    color: "#d4d4d8",
    fontSize: 13,
    fontWeight: "500",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: "#a1a1aa",
    fontSize: 14,
  },
  resultsList: {
    paddingVertical: 8,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 14,
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: "#27272a",
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  itemArtist: {
    color: "#a1a1aa",
    fontSize: 13,
  },
});
