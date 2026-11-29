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
          try {
            playerRef.current.pauseVideo();
            playerRef.current.mute?.();
          } catch (e) {}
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
        height: "300",
        width: "300",
        videoId: currentTrackIdRef.current || "4NRXx6U8ABQ",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: typeof window !== "undefined" ? window.location.origin : undefined,
        },
        events: {
          onReady: (event: any) => {
            isReadyRef.current = true;
            try {
              event.target.mute?.();
            } catch (e) {}

            // Only trigger YouTube iframe if audioManager is NOT playing ad-free direct stream
            if (!audioManager.getIsUsingHtmlAudio() && pendingVideoIdRef.current) {
              try {
                event.target.unMute?.();
                event.target.setVolume?.(100);
                event.target.loadVideoById(pendingVideoIdRef.current);
                event.target.playVideo();
              } catch (e) {}
              pendingVideoIdRef.current = null;
            }

            // Unset buffering once ready
            audioManager.setWebPlaybackState({
              isBuffering: false,
            });
          },
          onStateChange: (event: any) => {
            // YT.PlayerState: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
            const state = event.data;
            if (state === 1) {
              audioManager.setWebPlaybackState({
                isPlaying: true,
                isBuffering: false,
                error: null,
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
            } else if (state === 5 || state === -1) {
              audioManager.setWebPlaybackState({
                isBuffering: false,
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
  left: -9999,
  top: -9999,
  width: 300,
  height: 300,
  zIndex: -999,
};

const styles = StyleSheet.create({
  hiddenContainer: {
    position: "absolute",
    left: -9999,
    top: -9999,
    width: 300,
    height: 300,
    zIndex: -1,
  },
});
