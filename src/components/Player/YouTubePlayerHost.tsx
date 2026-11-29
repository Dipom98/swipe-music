import React from "react";
import { View } from "react-native";

interface YouTubePlayerHostProps {
  currentTrackId?: string;
}

/**
 * Pure Ad-Free Playback Architecture:
 * Audio streaming is handled directly via HTML5 Audio and the dedicated audio stream gateway.
 * YouTube IFrame embeds are completely disabled so YouTube cannot inject commercial video ads.
 */
export const YouTubePlayerHost: React.FC<YouTubePlayerHostProps> = () => {
  return <View style={{ width: 0, height: 0 }} />;
};
