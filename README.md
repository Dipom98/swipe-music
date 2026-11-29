# Swipe Music 🎵

A TikTok / Reels style music discovery and streaming application with on-device taste learning, reverse-engineered YouTube Music integration, and offline MP3 playback.

## Features

- **TikTok / Reels Style Swipe Feed**: Vertical swipe navigation through songs with spinning vinyl animations, live audio playback, and fluid transitions.
- **On-Device Music Taste Engine**: Analyzes your listen duration and swipe patterns to personalize your feed automatically. Quick skips down-rank artists, while completed listens and likes boost affinity.
- **My Vibe vs. Explore Toggle**: Switch between personalized radio recommendations ("My Vibe") and random genre discovery ("Explore").
- **Full-Track Synchronized Karaoke Lyrics**: Integrated synchronized lyrics powered by LRCLIB (`https://lrclib.net`) with active line magnification and auto-scrolling.
- **Instant Search**: Concurrently searches YouTube Music with in-memory caching and 0ms click-to-play song switching.
- **Local Device MP3 Downloader**: Download genuine 192kbps MP3 files directly to your device via bundled ffmpeg / yt-dlp transcoding.
- **In-App Offline Music Library**: Downloaded songs are stored in IndexedDB and can be played directly inside the app with zero internet connection, including a dedicated "Play All in Offline Swipe Feed" mode.
- **Custom Sound Equalizer**: Working 5-band frequency equalizer with mood presets (Bass Boost, Vocal Booster, Pop, Electronic).
- **Dark OLED Aesthetic**: Optimized high-contrast dark theme designed for mobile and web viewports.

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/Dipom98/swipe-music.git
cd swipe-music

# Install dependencies
npm install
```

### Running the App

```bash
# 1. Start the YouTube Music CORS & Audio Proxy (in terminal 1)
node proxy.js

# 2. Start the Expo Web App (in terminal 2)
npx expo start --web
```

Open [http://localhost:8081](http://localhost:8081) in your browser.

## Tech Stack

- **Frontend**: React Native, Expo, React Native Web, Lucide Icons, Expo Linear Gradient
- **Audio Engine**: YouTube Iframe Player API & HTML5 Local Blob Audio
- **Backend / Proxy**: Node.js CORS proxy with InnerTube integration and ffmpeg MP3 stream transcode
- **Storage**: IndexedDB for offline audio blobs & LocalStorage for taste memory
