import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import art from "./shared/lab/v6/brand.json";

function SymbolMark({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 150 150">
      <Path
        transform="translate(-11 164) scale(.1 -.1)"
        fill="#ff630b"
        d={art.shell}
      />
      <Path
        transform="translate(-11 164) scale(.1 -.1)"
        fill="white"
        d={art.bolt}
      />
    </Svg>
  );
}

function Letters({ size, dark }) {
  return (
    <Svg width={size * 3} height={size} viewBox="150 0 450 150">
      <Path
        transform="translate(169 139) scale(.1 -.1)"
        fill={dark ? "#fff" : "#202528"}
        d={art.fuel}
      />
      <Path
        transform="translate(382 139) scale(.1 -.1)"
        fill="#ff630b"
        d={art.sos}
      />
    </Svg>
  );
}

export function HeaderLogo() {
  const { width } = useWindowDimensions();
  const size = Math.min(26, width * 0.065);
  return (
    <View accessible accessibilityLabel="FuelSOS" style={styles.row}>
      <SymbolMark size={size} />
      <Letters size={size} />
    </View>
  );
}

export default function Intro({ finish, emergency, prepare }) {
  const dark = useColorScheme() === "dark";
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * 0.18, height * 0.32, 98);
  const [time] = useState(() => new Animated.Value(0));
  const [laidOut, setLaidOut] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (!laidOut) return;
    let active = true;
    const animation = Animated.timing(time, {
      toValue: 1750,
      duration: 1750,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
    });
    let frame, load, timeout;
    function staticLogo() {
      if (!active) return;
      animation.stop();
      clearTimeout(load);
      clearTimeout(timeout);
      setStill(true);
      prepare();
      timeout = setTimeout(finish, 750);
    }
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (reduced) => {
        if (reduced) staticLogo();
      },
    );
    timeout = setTimeout(finish, 3500);
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!active) return;
        if (reduce) return staticLogo();
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (!active) return;
            load = setTimeout(prepare, 950);
            animation.start(({ finished }) => {
              if (active && finished) finish();
            });
          });
        });
      })
      .catch(staticLogo);
    return () => {
      active = false;
      if (frame != null) cancelAnimationFrame(frame);
      clearTimeout(load);
      clearTimeout(timeout);
      listener.remove();
      animation.stop();
    };
  }, [finish, prepare, time, laidOut]);
  const tween = (inputRange, outputRange) =>
    time.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
  return (
    <Animated.View
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0 && layout.height > 0) setLaidOut(true);
      }}
      accessibilityViewIsModal
      style={[
        styles.page,
        {
          backgroundColor: dark ? "#141719" : "#fff",
          opacity: still ? 1 : tween([1400, 1750], [1, 0]),
        },
      ]}
    >
      <View style={styles.row} accessible accessibilityLabel="FuelSOS">
        {still ? (
          <>
            <SymbolMark size={size} />
            <Letters size={size} dark={dark} />
          </>
        ) : (
          <>
            <Animated.View
              style={{
                opacity: tween([0, 200], [0.75, 1]),
                transform: [
                  {
                    translateX: tween(
                      [340, 520, 740, 940],
                      [1.5 * size, 0.48 * size, 0.06 * size, 0],
                    ),
                  },
                  { scale: tween([0, 160, 380], [0.78, 0.96, 1]) },
                ],
              }}
            >
              <SymbolMark size={size} />
            </Animated.View>
            <Animated.View
              style={{
                opacity: tween([520, 940], [0, 1]),
                transform: [
                  {
                    translateX: tween(
                      [520, 690, 1040],
                      [size * 0.2, size * 0.04, 0],
                    ),
                  },
                ],
              }}
            >
              <Letters size={size} dark={dark} />
            </Animated.View>
          </>
        )}
      </View>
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
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center" },
  page: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    bottom: 0,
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
