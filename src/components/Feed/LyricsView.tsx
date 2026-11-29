import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import {
  LyricLine,
  fetchLyricsForTrack,
} from "../../services/lyrics/lyricsService";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

interface LyricsViewProps {
  trackId: string;
  title: string;
  artist: string;
  durationSec?: number;
  positionMs: number;
  onSeek: (positionMs: number) => void;
}

export const LyricsView: React.FC<LyricsViewProps> = ({
  trackId,
  title,
  artist,
  durationSec = 180,
  positionMs,
  onSeek,
}) => {
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const flatListRef = useRef<FlatList>(null);
  const activeIndexRef = useRef<number>(-1);

  useEffect(() => {
    fetchLyricsForTrack(trackId, title, artist, durationSec).then((lines) => {
      setLyrics(lines);
    });
  }, [trackId, title, artist, durationSec]);

  // Find active line index
  let activeIndex = 0;
  for (let i = 0; i < lyrics.length; i++) {
    if (positionMs >= lyrics[i].timeMs) {
      activeIndex = i;
    } else {
      break;
    }
  }

  // Auto-scroll to center active line
  useEffect(() => {
    if (lyrics.length > 0 && activeIndex !== activeIndexRef.current) {
      activeIndexRef.current = activeIndex;
      try {
        flatListRef.current?.scrollToIndex({
          index: activeIndex,
          animated: true,
          viewPosition: 0.45, // center on screen
        });
      } catch (e) {
        // FlatList layout not ready
      }
    }
  }, [activeIndex, lyrics.length]);

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={lyrics}
        keyExtractor={(_, index) => `${trackId}-line-${index}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, index) => ({
          length: 70,
          offset: 70 * index,
          index,
        })}
        onScrollToIndexFailed={({ index }) => {
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({
              index,
              animated: true,
              viewPosition: 0.45,
            });
          }, 100);
        }}
        renderItem={({ item, index }) => {
          const isActive = index === activeIndex;
          return (
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.lineContainer, isActive && styles.activeLineBox]}
              onPress={() => onSeek(item.timeMs)}
            >
              <Text
                style={[
                  styles.lyricText,
                  isActive ? styles.activeText : styles.inactiveText,
                ]}
              >
                {item.text}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: SCREEN_WIDTH - 85,
    marginRight: 85,
    marginTop: 70,
    marginBottom: 110,
    overflow: "hidden",
  },
  listContent: {
    paddingVertical: 50,
    paddingHorizontal: 16,
    gap: 14,
  },
  lineContainer: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  activeLineBox: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderLeftWidth: 3,
    borderLeftColor: "#38bdf8",
  },
  lyricText: {
    letterSpacing: -0.2,
  },
  activeText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 30,
    textShadowColor: "rgba(56, 189, 248, 0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  inactiveText: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
});
