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
  Platform,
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
import { WelcomeScreen } from "../components/Welcome/WelcomeScreen";
import { THEME } from "../styles/theme";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const FIRST_LAUNCH_KEY = "swipe_music_first_install_completed";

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
  const [isFirstLaunch, setIsFirstLaunch] = useState<boolean>(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(FIRST_LAUNCH_KEY) !== "true";
    }
    return false;
  });
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [tracksLoaded, setTracksLoaded] = useState(false);
  const [loaderFinished, setLoaderFinished] = useState(false);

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

  // Enter from Welcome screen (first time install)
  const handleEnterFromWelcome = useCallback(async () => {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(FIRST_LAUNCH_KEY, "true");
    }
    setIsFirstLaunch(false);
    setLoadingInitial(false);

    if (tracksRef.current.length > 0) {
      const topTrack = tracksRef.current[0];
      trackStartTimeRef.current = Date.now();
      await audioManager.playTrack(topTrack.id);
      if (tracksRef.current.length > 1) {
        audioManager.preloadNextTrack(tracksRef.current[1].id);
      }
    }
  }, [audioManager]);

  // Handle loader animation completion for returning users
  const handleLoaderFinished = useCallback(() => {
    setLoaderFinished(true);
  }, []);

  useEffect(() => {
    if (loaderFinished && tracksLoaded) {
      setLoadingInitial(false);
    }
  }, [loaderFinished, tracksLoaded]);

  // Initial load: feed initialization & session resume
  useEffect(() => {
    async function initFeed() {
      try {
        const initial = await fetchTrendingTracks();
        const lastSession = tasteEngine.getLastSession();

        if (lastSession && lastSession.track) {
          // Returning user: resume the exact song and timestamp
          const resumeTrack = lastSession.track;
          const resumePos = lastSession.positionMs || 0;
          const remaining = initial.filter((t) => t.id !== resumeTrack.id);
          const fullFeed = [resumeTrack, ...remaining];

          setTracks(fullFeed);
          setCurrentIndex(0);
          setTracksLoaded(true);

          // If NOT first launch, start audio playback in background while loading screen displays
          if (!isFirstLaunch) {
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
          }
        } else {
          setTracks(initial);
          setCurrentIndex(0);
          setTracksLoaded(true);

          if (!isFirstLaunch && initial.length > 0) {
            trackStartTimeRef.current = Date.now();
            await audioManager.playTrack(initial[0].id);
            if (initial.length > 1) {
              audioManager.preloadNextTrack(initial[1].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to init feed:", err);
        setTracksLoaded(true);
      }
    }

    initFeed();
  }, [isFirstLaunch]);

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

  // Central song navigation function for Skip, Swiping, and Viewable transitions
  const goToTrackIndex = useCallback(
    (newIndex: number) => {
      const currentList = tracksRef.current;
      if (
        newIndex < 0 ||
        newIndex >= currentList.length ||
        newIndex === currentIndexRef.current
      ) {
        return;
      }

      const prevIndex = currentIndexRef.current;
      const prevTrack = currentList[prevIndex];
      const now = Date.now();
      const listenedSec = Math.floor((now - trackStartTimeRef.current) / 1000);

      // 1. Process taste signal from previous track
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

      // 2. Switch index and play immediately
      setCurrentIndex(newIndex);
      currentIndexRef.current = newIndex;
      trackStartTimeRef.current = Date.now();
      const currentTrack = currentList[newIndex];
      if (currentTrack) {
        audioManager.playTrack(currentTrack.id);
        tasteEngine.saveLastSession(currentTrack, 0);

        try {
          flatListRef.current?.scrollToIndex({
            index: newIndex,
            animated: true,
          });
        } catch {
          flatListRef.current?.scrollToOffset({
            offset: newIndex * SCREEN_HEIGHT,
            animated: true,
          });
        }

        const nextIndex = newIndex + 1;
        if (nextIndex < currentList.length) {
          audioManager.preloadNextTrack(currentList[nextIndex].id);
        }

        // Infinite feed refill
        if (nextIndex >= currentList.length - 2) {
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
    },
    [audioManager, tasteEngine, vibeMode]
  );

  const handleSwipeNext = useCallback(() => {
    goToTrackIndex(currentIndexRef.current + 1);
  }, [goToTrackIndex]);

  const handleSwipePrev = useCallback(() => {
    goToTrackIndex(currentIndexRef.current - 1);
  }, [goToTrackIndex]);

  // Handle Swipe / Viewable Item Change with preloading
  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: ViewToken[];
      changed: ViewToken[];
    }) => {
      if (viewableItems.length === 0) return;
      const newIndex = viewableItems[0].index;
      if (
        newIndex !== null &&
        newIndex !== undefined &&
        newIndex !== currentIndexRef.current
      ) {
        goToTrackIndex(newIndex);
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  // Toggle play/pause
  const handleTogglePlay = useCallback(() => {
    audioManager.togglePlay();
  }, [audioManager]);

  // User tapped like (instant optimistic feedback + taste engine learning)
  const handleLike = useCallback(
    async (track: Track) => {
      const isAlreadyLiked = likedTrackIds.has(track.id);
      if (isAlreadyLiked) {
        setLikedTrackIds((prev) => {
          const next = new Set(prev);
          next.delete(track.id);
          return next;
        });
        tasteEngine.onExplicitUnlike(track.id);
      } else {
        setLikedTrackIds((prev) => new Set(prev).add(track.id));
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
      handleSwipeNext();
    },
    [tasteEngine, handleSwipeNext]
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

  // Web gesture listener for seamless wheel and touch swiping across browsers
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    let touchStartY = 0;
    let touchStartTime = 0;
    let lastWheelTime = 0;

    const handleWheel = (e: WheelEvent) => {
      if (searchVisible || settingsVisible || isFirstLaunch || loadingInitial) return;
      const now = Date.now();
      if (now - lastWheelTime < 500) return;

      if (e.deltaY > 30) {
        lastWheelTime = now;
        handleSwipeNext();
      } else if (e.deltaY < -30) {
        lastWheelTime = now;
        handleSwipePrev();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (searchVisible || settingsVisible || isFirstLaunch || loadingInitial) return;
      if (e.touches && e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        touchStartTime = Date.now();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (searchVisible || settingsVisible || isFirstLaunch || loadingInitial) return;
      if (e.changedTouches && e.changedTouches.length > 0) {
        const deltaY = e.changedTouches[0].clientY - touchStartY;
        const deltaTime = Date.now() - touchStartTime;
        if (Math.abs(deltaY) > 35 && deltaTime < 800) {
          if (deltaY < 0) {
            handleSwipeNext();
          } else {
            handleSwipePrev();
          }
        }
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [
    handleSwipeNext,
    handleSwipePrev,
    searchVisible,
    settingsVisible,
    isFirstLaunch,
    loadingInitial,
  ]);

  if (isFirstLaunch) {
    return <WelcomeScreen onEnter={handleEnterFromWelcome} />;
  }

  if (loadingInitial) {
    return (
      <CreativeLoader
        statusText="Welcome back"
        subtitleText="Picking up right where your vibe left off."
        onFinish={handleLoaderFinished}
        durationMs={1500}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Top Floating Header (Stitch Layout) */}
      <SafeAreaView style={styles.topHeaderSafeArea}>
        <View style={styles.topHeader}>
          {/* Left spacing anchor matching right button width */}
          <View style={styles.headerSpacer} />

          {/* Vibe / Explore Mode Toggle Tabs */}
          <VibeToggle mode={vibeMode} onToggle={handleVibeToggle} />

          {/* Top-Right Search Icon Button */}
          <TouchableOpacity
            style={styles.searchIconButton}
            onPress={() => setSearchVisible(true)}
            activeOpacity={0.8}
            accessibilityLabel="Search music"
          >
            <Search size={20} color={THEME.colors.onSurface} />
          </TouchableOpacity>
        </View>

        {/* Subtle Mode Context Pill */}
        <View style={styles.contextPillRow}>
          <View style={styles.contextPill}>
            <View style={styles.contextDot} />
            <Text style={styles.contextText}>
              {vibeMode === "VIBE"
                ? "Playing to your vibe"
                : "Discovering diverse sounds"}
            </Text>
          </View>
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
            onSwipeNext={handleSwipeNext}
            onSwipePrev={handleSwipePrev}
          />
        )}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        onMomentumScrollEnd={(event) => {
          const offsetY = event.nativeEvent.contentOffset.y;
          const index = Math.round(offsetY / SCREEN_HEIGHT);
          if (index !== currentIndexRef.current) {
            goToTrackIndex(index);
          }
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollToIndexFailed={(info) => {
          setTimeout(() => {
            flatListRef.current?.scrollToOffset({
              offset: info.index * SCREEN_HEIGHT,
              animated: true,
            });
          }, 50);
        }}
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
    backgroundColor: THEME.colors.surfaceLowest, // #0E0E14
  },
  topHeaderSafeArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    alignItems: "center",
  },
  topHeader: {
    width: "100%",
    maxWidth: 420,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  searchIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(42, 41, 48, 0.8)", // bg-dark-surface-container-high/80
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  contextPillRow: {
    alignItems: "center",
    marginTop: 4,
  },
  contextPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: THEME.radii.pill,
    backgroundColor: "rgba(14, 14, 20, 0.65)", // bg-dark-surface-container-lowest/65
    borderWidth: 1,
    borderColor: "rgba(92, 63, 65, 0.2)",
  },
  contextDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.tertiary, // #62DDA0
  },
  contextText: {
    color: THEME.colors.onSurfaceMuted,
    fontSize: 11,
    fontWeight: "600",
  },
});
