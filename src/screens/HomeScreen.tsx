import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ViewToken,
} from "react-native";
import { Search } from "lucide-react-native";
import { Track, fetchTrendingTracks, fetchRadioTracks } from "../services/youtube/innertube";
import { AudioManager, PlaybackState } from "../services/player/audioManager";
import { TasteEngine } from "../services/recommendation/tasteEngine";
import { TrackCard } from "../components/Feed/TrackCard";
import { SearchModal } from "../components/Search/SearchModal";
import { YouTubePlayerHost } from "../components/Player/YouTubePlayerHost";
import { VibeToggle, VibeMode } from "../components/Header/VibeToggle";
import { SettingsModal } from "../components/Settings/SettingsModal";
import { CreativeLoader } from "../components/Common/CreativeLoader";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export const HomeScreen: React.FC = () => {
  const tasteEngine = useRef(TasteEngine.getInstance()).current;
  const audioManager = useRef(AudioManager.getInstance()).current;
  const flatListRef = useRef<FlatList<Track>>(null);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    isBuffering: false,
  });
  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(
    tasteEngine.getLikedTrackIds()
  );
  const [searchVisible, setSearchVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [vibeMode, setVibeMode] = useState<VibeMode>("VIBE");
  const [showLyrics, setShowLyrics] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Track start time for calculating swipe-away duration
  const trackStartTimeRef = useRef<number>(Date.now());
  const currentIndexRef = useRef<number>(0);
  const tracksRef = useRef<Track[]>([]);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Subscribe to playback status updates
  useEffect(() => {
    const unsubscribe = audioManager.subscribe((state) => {
      setPlaybackState(state);
    });
    return unsubscribe;
  }, [audioManager]);

  // Periodic session saving so resume point is always current in background
  useEffect(() => {
    const currentTrack = tracks[currentIndex];
    if (currentTrack && playbackState.positionMs > 2000) {
      tasteEngine.saveLastSession(currentTrack, playbackState.positionMs);
    }
  }, [currentIndex, tracks, Math.floor(playbackState.positionMs / 4000)]);

  // Initial load: seamless playback without any blocking welcome widgets
  useEffect(() => {
    async function initFeed() {
      setLoadingInitial(true);
      try {
        const initial = await fetchTrendingTracks();
        const lastSession = tasteEngine.getLastSession();

        if (lastSession && lastSession.track) {
          // Returning user: seamlessly resume the exact song and timestamp
          const resumeTrack = lastSession.track;
          const resumePos = lastSession.positionMs || 0;
          const remaining = initial.filter((t) => t.id !== resumeTrack.id);
          const fullFeed = [resumeTrack, ...remaining];

          setTracks(fullFeed);
          setCurrentIndex(0);
          setLoadingInitial(false);

          trackStartTimeRef.current = Date.now();
          await audioManager.playTrack(resumeTrack.id);
          if (resumePos > 1000) {
            setTimeout(() => {
              audioManager.seekTo(resumePos);
            }, 350);
          }
          if (fullFeed.length > 1) {
            audioManager.preloadNextTrack(fullFeed[1].id);
          }
        } else {
          // First time opening: start from top track immediately
          setTracks(initial);
          setCurrentIndex(0);
          setLoadingInitial(false);

          if (initial.length > 0) {
            trackStartTimeRef.current = Date.now();
            await audioManager.playTrack(initial[0].id);
            if (initial.length > 1) {
              audioManager.preloadNextTrack(initial[1].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to init feed:", err);
        setLoadingInitial(false);
      }
    }

    initFeed();
  }, []);

  // Toggle between "My Vibe" and "Explore / Random"
  const handleVibeToggle = useCallback(
    async (newMode: VibeMode) => {
      setVibeMode(newMode);

      if (newMode === "EXPLORE") {
        // Explore mode: fetch diverse discovery tracks across different genres
        const randomTracks = await tasteEngine.getDiscoveryTracks();
        if (randomTracks.length > 0) {
          setTracks((prev) => {
            const current = prev.slice(0, currentIndexRef.current + 1);
            return [...current, ...randomTracks];
          });
        }
      } else {
        // My Vibe mode: re-seed with user taste & radio of current/liked songs
        const currentTrack = tracksRef.current[currentIndexRef.current];
        const vibeTracks = await tasteEngine.getMyVibeFeed(currentTrack);
        if (vibeTracks.length > 0) {
          setTracks((prev) => {
            const current = prev.slice(0, currentIndexRef.current + 1);
            const existingIds = new Set(current.map((t) => t.id));
            const fresh = vibeTracks.filter((t) => !existingIds.has(t.id));
            return [...current, ...fresh];
          });
        }
      }
    },
    [tasteEngine]
  );

  const handleSeek = useCallback(
    (positionMs: number) => {
      audioManager.seekTo(positionMs);
    },
    [audioManager]
  );

  // Handle Swipe / Viewable Item Change with preloading
  const onViewableItemsChanged = useRef(
    async ({
      viewableItems,
    }: {
      viewableItems: ViewToken[];
      changed: ViewToken[];
    }) => {
      if (viewableItems.length === 0) return;

      const newIndex = viewableItems[0].index;
      if (
        newIndex === null ||
        newIndex === undefined ||
        newIndex === currentIndexRef.current
      ) {
        return;
      }

      const prevIndex = currentIndexRef.current;
      const prevTrack = tracksRef.current[prevIndex];
      const now = Date.now();
      const listenedSec = Math.floor((now - trackStartTimeRef.current) / 1000);

      // 1. Process taste signal from the song we just swiped away from
      if (prevTrack) {
        tasteEngine
          .onTrackInteracted(
            prevTrack,
            listenedSec,
            prevTrack.durationSec || 180
          )
          .then(({ newRecommendations }) => {
            if (vibeMode === "VIBE" && newRecommendations.length > 0) {
              setTracks((prev) => {
                const existingIds = new Set(prev.map((t) => t.id));
                const fresh = newRecommendations.filter(
                  (t) => !existingIds.has(t.id)
                );
                return [...prev, ...fresh];
              });
            }
          });
      }

      // 2. Play new track immediately
      setCurrentIndex(newIndex);
      trackStartTimeRef.current = Date.now();
      const currentTrack = tracksRef.current[newIndex];
      if (currentTrack) {
        audioManager.playTrack(currentTrack.id);
        tasteEngine.saveLastSession(currentTrack, 0);

        const nextIndex = newIndex + 1;
        if (nextIndex < tracksRef.current.length) {
          audioManager.preloadNextTrack(tracksRef.current[nextIndex].id);
        }

        // Infinite feed refill
        if (nextIndex >= tracksRef.current.length - 2) {
          if (vibeMode === "EXPLORE") {
            tasteEngine.getDiscoveryTracks().then((fresh) => {
              setTracks((prev) => [...prev, ...fresh]);
            });
          } else {
            tasteEngine.getMyVibeFeed(currentTrack).then((fresh) => {
              setTracks((prev) => {
                const existing = new Set(prev.map((t) => t.id));
                const distinct = fresh.filter((t) => !existing.has(t.id));
                return [...prev, ...distinct];
              });
            });
          }
        }
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 70,
  }).current;

  // Toggle play/pause
  const handleTogglePlay = useCallback(() => {
    audioManager.togglePlay();
  }, [audioManager]);

  // User tapped like
  const handleLike = useCallback(
    async (track: Track) => {
      const isAlreadyLiked = likedTrackIds.has(track.id);
      if (isAlreadyLiked) {
        tasteEngine.onExplicitUnlike(track.id);
        setLikedTrackIds(tasteEngine.getLikedTrackIds());
      } else {
        const recs = await tasteEngine.onExplicitLike(track);
        setLikedTrackIds(tasteEngine.getLikedTrackIds());

        if (recs.length > 0) {
          setTracks((prev) => {
            const existing = new Set(prev.map((t) => t.id));
            const fresh = recs.filter((t) => !existing.has(t.id));
            return [...prev, ...fresh];
          });
        }
      }
    },
    [likedTrackIds, tasteEngine]
  );

  // User tapped skip button (instant audio switch)
  const handleDislike = useCallback(
    (track: Track) => {
      tasteEngine.onExplicitDislike(track);

      const nextIndex = currentIndex + 1;
      if (nextIndex < tracks.length) {
        const nextTrack = tracks[nextIndex];
        // Start audio immediately without waiting for scroll animation
        audioManager.playTrack(nextTrack.id);
        setCurrentIndex(nextIndex);
        trackStartTimeRef.current = Date.now();
        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });
      }
    },
    [currentIndex, tracks, tasteEngine, audioManager]
  );

  // User selected a track from search: instant play with zero blocking delay
  const handleSelectSearchResult = useCallback(
    (track: Track) => {
      setTracks([track]);
      setCurrentIndex(0);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      trackStartTimeRef.current = Date.now();
      audioManager.playTrack(track.id);

      // Populate queue asynchronously in background
      fetchRadioTracks(track.id).then((radio) => {
        const ranked = tasteEngine.filterAndRankTracks(radio);
        setTracks((prev) => {
          if (prev.length > 0 && prev[0].id === track.id) {
            const existing = new Set(prev.map((t) => t.id));
            const distinct = ranked.filter((t) => !existing.has(t.id));
            return [track, ...distinct];
          }
          return prev;
        });
        if (ranked.length > 0) {
          audioManager.preloadNextTrack(ranked[0].id);
        }
      });
    },
    [audioManager, tasteEngine]
  );

  // Play a single downloaded offline track from Settings
  const handlePlayDownloadedTrack = useCallback(
    (track: Track) => {
      setTracks([track]);
      setCurrentIndex(0);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      trackStartTimeRef.current = Date.now();
      audioManager.playTrack(track.id);
    },
    [audioManager]
  );

  // Play all downloaded songs in an offline TikTok swipe feed
  const handlePlayOfflineFeed = useCallback(
    (offlineTracks: Track[]) => {
      if (offlineTracks.length === 0) return;
      setTracks(offlineTracks);
      setCurrentIndex(0);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      trackStartTimeRef.current = Date.now();
      audioManager.playTrack(offlineTracks[0].id);
    },
    [audioManager]
  );

  if (loadingInitial) {
    return <CreativeLoader />;
  }

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Top Floating Header */}
      <SafeAreaView style={styles.topHeaderSafeArea}>
        <View style={styles.topHeader}>
          {/* Brand Title (Clean text, no icon logo) */}
          <View style={styles.brandContainer}>
            <Text style={styles.logoText}>Swipe Music</Text>
          </View>

          {/* Vibe / Explore Mode Toggle */}
          <VibeToggle mode={vibeMode} onToggle={handleVibeToggle} />

          {/* Search Button */}
          <TouchableOpacity
            style={styles.searchIconButton}
            onPress={() => setSearchVisible(true)}
          >
            <Search size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Vertical Pager Feed */}
      <FlatList
        ref={flatListRef}
        data={tracks}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={({ item, index }) => (
          <TrackCard
            track={item}
            isActive={index === currentIndex}
            playbackState={playbackState}
            isLiked={likedTrackIds.has(item.id)}
            showLyrics={showLyrics}
            onTogglePlay={handleTogglePlay}
            onLike={() => handleLike(item)}
            onDislike={() => handleDislike(item)}
            onToggleLyrics={() => setShowLyrics(!showLyrics)}
            onOpenSettings={() => setSettingsVisible(true)}
            onSeek={handleSeek}
          />
        )}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: SCREEN_HEIGHT,
          offset: SCREEN_HEIGHT * index,
          index,
        })}
      />

      {/* Search Modal */}
      <SearchModal
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        onSelectTrack={handleSelectSearchResult}
      />

      {/* Full Features Settings Modal */}
      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        onPlayTrack={handlePlayDownloadedTrack}
        onPlayOfflineFeed={handlePlayOfflineFeed}
      />

      {/* Embedded High-Fidelity Audio Host */}
      <YouTubePlayerHost currentTrackId={tracks[currentIndex]?.id} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#09090b",
  },
  topHeaderSafeArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  brandContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  searchIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
});
