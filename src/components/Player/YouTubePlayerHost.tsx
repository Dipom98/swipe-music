import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { AudioManager } from "../../services/player/audioManager";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YouTubePlayerHostProps {
  currentTrackId?: string;
}

export const YouTubePlayerHost: React.FC<YouTubePlayerHostProps> = ({
  currentTrackId,
}) => {
  const playerRef = useRef<any>(null);
  const isReadyRef = useRef<boolean>(false);
  const pendingVideoIdRef = useRef<string | null>(null);
  const audioManager = useRef(AudioManager.getInstance()).current;
  const currentTrackIdRef = useRef<string | undefined>(currentTrackId);

  useEffect(() => {
    currentTrackIdRef.current = currentTrackId;
  }, [currentTrackId]);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    // Connect this host to AudioManager
    audioManager.registerPlayerController({
      playVideo: (videoId: string) => {
        if (playerRef.current && isReadyRef.current) {
          try {
            playerRef.current.unMute?.();
            playerRef.current.setVolume?.(100);
          } catch (e) {}
          playerRef.current.loadVideoById(videoId);
          playerRef.current.playVideo();
        } else {
          pendingVideoIdRef.current = videoId;
        }
      },
      pauseVideo: () => {
        if (playerRef.current && isReadyRef.current) {
          playerRef.current.pauseVideo();
        }
      },
      resumeVideo: () => {
        if (playerRef.current && isReadyRef.current) {
          try {
            playerRef.current.unMute?.();
            playerRef.current.setVolume?.(100);
          } catch (e) {}
          playerRef.current.playVideo();
        }
      },
      seekTo: (seconds: number) => {
        if (playerRef.current && isReadyRef.current) {
          playerRef.current.seekTo(seconds, true);
        }
      },
    });

    // 1. Inject YouTube Iframe API Script
    const existingScript = document.getElementById("yt-iframe-api");
    if (!existingScript) {
      const tag = document.createElement("script");
      tag.id = "yt-iframe-api";
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }

    // 2. Initialize Player
    const initPlayer = () => {
      if (playerRef.current) return;

      playerRef.current = new window.YT.Player("yt-audio-player", {
        height: "200",
        width: "200",
        videoId: currentTrackIdRef.current || "kJQP7kiw5Fk",
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            isReadyRef.current = true;
            try {
              event.target.unMute?.();
              event.target.setVolume?.(100);
            } catch (e) {}

            const targetVideoId =
              pendingVideoIdRef.current || currentTrackIdRef.current;
            if (targetVideoId) {
              event.target.loadVideoById(targetVideoId);
              event.target.playVideo();
              pendingVideoIdRef.current = null;
            }
          },
          onStateChange: (event: any) => {
            // YT.PlayerState: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
            const state = event.data;
            if (state === 1) {
              audioManager.setWebPlaybackState({
                isPlaying: true,
                isBuffering: false,
              });
            } else if (state === 2) {
              audioManager.setWebPlaybackState({
                isPlaying: false,
                isBuffering: false,
              });
            } else if (state === 3) {
              audioManager.setWebPlaybackState({
                isBuffering: true,
              });
            } else if (state === 0) {
              // Video ended -> trigger next
              audioManager.setWebPlaybackState({
                isPlaying: false,
                isBuffering: false,
              });
            }
          },
          onError: (event: any) => {
            console.warn("YouTube Player error:", event.data);
            audioManager.setWebPlaybackState({
              isBuffering: false,
              error: `YouTube playback error (${event.data})`,
            });
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    // 3. Progress ticker
    const interval = setInterval(() => {
      if (playerRef.current && isReadyRef.current) {
        try {
          const currentTime = playerRef.current.getCurrentTime?.() || 0;
          const duration = playerRef.current.getDuration?.() || 0;
          if (duration > 0) {
            audioManager.setWebPlaybackState({
              positionMs: Math.floor(currentTime * 1000),
              durationMs: Math.floor(duration * 1000),
            });
          }
        } catch (e) {
          // ignore
        }
      }
    }, 500);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // When track changes, load it into the player
  useEffect(() => {
    if (currentTrackId && playerRef.current && isReadyRef.current) {
      playerRef.current.loadVideoById(currentTrackId);
      playerRef.current.playVideo();
    }
  }, [currentTrackId]);

  if (Platform.OS !== "web") {
    return null;
  }

  return (
    <View style={styles.hiddenContainer}>
      <div id="yt-audio-player" style={hiddenIframeStyle} />
    </View>
  );
};

const hiddenIframeStyle: React.CSSProperties = {
  position: "fixed",
  bottom: 0,
  right: 0,
  width: 1,
  height: 1,
  opacity: 0.01,
  pointerEvents: "none",
  zIndex: -999,
};

const styles = StyleSheet.create({
  hiddenContainer: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 1,
    height: 1,
    opacity: 0,
    pointerEvents: "none",
    zIndex: -1,
  },
});
