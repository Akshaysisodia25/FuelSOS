import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

function Clip({ finish }) {
  const player = useVideoPlayer(
    require("./shared/FuelSOS_logo_reveal.mp4"),
    (p) => {
      p.muted = true;
      p.loop = false;
      p.audioMixingMode = "mixWithOthers";
    },
  );
  useEffect(() => {
    const end = player.addListener("playToEnd", finish);
    const status = player.addListener("statusChange", (event) => {
      if (event.status === "error") finish();
    });
    if (player.status === "error") finish();
    else player.play();
    return () => {
      end.remove();
      status.remove();
    };
  }, [player, finish]);
  return (
    <VideoView
      style={{ width: "100%", aspectRatio: 16 / 9 }}
      player={player}
      nativeControls={false}
      contentFit="contain"
      surfaceType="textureView"
    />
  );
}

export default function Intro({ finish, emergency }) {
  const [play, setPlay] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (active) {
          if (reduced) finish();
          else setPlay(true);
        }
      })
      .catch(finish);
    const timer = setTimeout(finish, 6500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [finish]);
  return (
    <View style={styles.page} accessibilityViewIsModal>
      {play && <Clip finish={finish} />}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={emergency}
          style={styles.sos}
        >
          <Text style={styles.danger}>Emergency help</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={finish}
          style={styles.skip}
        >
          <Text style={styles.label}>Skip intro ›</Text>
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  actions: {
    position: "absolute",
    bottom: 28,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  skip: { backgroundColor: "#f4f3f0", padding: 15, borderRadius: 14 },
  sos: { backgroundColor: "#fff1ef", padding: 15, borderRadius: 14 },
  danger: { fontWeight: "700", color: "#a22c19" },
  label: { fontWeight: "700", color: "#232323" },
});
