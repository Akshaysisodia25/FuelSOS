import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  View,
  Text,
  Pressable,
} from "react-native";
import { WebView } from "react-native-webview";
import { history } from "./records";
import { position, read, save, notify } from "./device";
import { places } from "./shared/src/places";
import Intro from "./Intro";
import html from "./shared/shell";

const baseUrl = "https://fuelsos-v6-demo.vercel.app/";
const source = { html, baseUrl };
const web = Platform.OS === "web";
const fill = { width: "100%", height: "100%", border: 0 };
function allow({ url }) {
  if (url === "about:blank" || url === baseUrl) return true;
  if (url.startsWith("https://www.openstreetmap.org/"))
    Linking.openURL(url).catch(() => Alert.alert("Map unavailable"));
  return false;
}

async function saveRide(c) {
  if (
    !c ||
    !["approve", "finish", "leave"].includes(c.op) ||
    !Number.isInteger(c.location) ||
    !places[c.location] ||
    !Number.isInteger(c.service) ||
    c.service < 0 ||
    c.service > 8 ||
    ![c.exp, c.departed, c.arrival, c.offer?.total, c.extra, c.credit].every(
      Number.isFinite,
    ) ||
    ![c.vehicle, c.offer?.name, c.state].every(
      (x) => typeof x === "string" && x.length < 90,
    )
  )
    return;
  const rows = JSON.parse((await read("rides")) || "[]");
  await save(
    "rides",
    JSON.stringify(history(rows, c, c.op === "leave" ? "Cancelled" : c.state)),
  );
  await notify(c.op, c);
}

export default function Website({ fallback, tools }) {
  const frame = useRef(null);
  const [mode, setMode] = useState(null);
  const [opening, setOpening] = useState(true);
  const [ready, setReady] = useState(false);
  const [attempt, retry] = useState(0);
  const [mounted, setMounted] = useState(web);
  const prepare = React.useCallback(() => setMounted(true), []);
  const finish = React.useCallback(() => {
    setMounted(true);
    setOpening(false);
  }, []);
  useEffect(() => {
    if (web) return;
    let background = AppState.currentState === "background";
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "background") background = true;
      if (state === "active" && background) {
        background = false;
        if (!mode) setOpening(true);
      }
    });
    return () => listener.remove();
  }, [mode]);
  const fail = React.useCallback(() => setMode("fallback"), []);
  const receive = React.useCallback(async (raw) => {
    if (typeof raw !== "string" || raw.length > 2048) return;
    let event;
    try {
      event = JSON.parse(raw);
    } catch {
      return;
    }
    switch (event?.type) {
      case "ready":
        setReady(true);
        break;
      case "history":
        setMode("history");
        break;
      case "account":
        setMode("alerts");
        break;
      case "gps": {
        if (web) return;
        let result = null;
        try {
          const { latitude, longitude } = await position();
          result = { latitude, longitude };
        } catch {}
        frame.current?.injectJavaScript(
          "window.resolveGPS?.(" + JSON.stringify(result) + ");true;",
        );
        break;
      }
      case "ride":
        try {
          await saveRide(event.payload);
        } catch {
          Alert.alert("Could not save history or schedule a reminder.");
        }
        break;
      case "back":
        BackHandler.exitApp();
        break;
    }
  }, []);
  useEffect(() => {
    if (!mounted || ready || mode) return;
    const timer = setTimeout(fail, 15000);
    return () => clearTimeout(timer);
  }, [mounted, ready, mode, fail]);
  useEffect(() => {
    if (web) {
      const listener = (e) => {
        if (
          e.source === frame.current?.contentWindow &&
          e.origin === window.location.origin
        )
          receive(e.data);
      };
      window.addEventListener("message", listener);
      return () => window.removeEventListener("message", listener);
    }
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (mode) {
        setMode(null);
        return true;
      }
      if (opening) {
        finish();
        return true;
      }
      if (!ready) return false;
      frame.current?.injectJavaScript(
        'var d=document.querySelector("dialog[open]");if(d)d.close();else window.deviceAction("back");true;',
      );
      return true;
    });
    return () => sub.remove();
  }, [receive, mode, ready, opening, finish]);
  const emergency = () => {
    finish();
    setMode("sos");
  };
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={opening || !!mode}
        importantForAccessibility={
          opening || mode ? "no-hide-descendants" : "auto"
        }
      >
        {!mounted ? null : web ? (
          <iframe
            key={attempt}
            ref={frame}
            title="FuelSOS V6"
            srcDoc={html}
            style={fill}
          />
        ) : (
          <WebView
            key={attempt}
            ref={frame}
            source={source}
            style={{ flex: 1 }}
            androidLayerType="hardware"
            originWhitelist={["*"]}
            allowFileAccess={false}
            mixedContentMode="never"
            geolocationEnabled={false}
            thirdPartyCookiesEnabled={false}
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={allow}
            onError={fail}
            onRenderProcessGone={fail}
            onMessage={({ nativeEvent: e }) => {
              if (e.url === baseUrl || e.url === "about:blank") receive(e.data);
            }}
          />
        )}
      </View>
      {!ready && !opening && !mode && (
        <Pressable onPress={emergency} style={styles.loading}>
          <Text>Emergency help · 112</Text>
        </Pressable>
      )}
      {opening && (
        <Intro prepare={prepare} finish={finish} emergency={emergency} />
      )}
      {mode && mode !== "fallback" && tools(mode, () => setMode(null))}
      {mode === "fallback" && (
        <View style={styles.overlay}>
          <Pressable
            accessibilityRole="button"
            style={styles.back}
            onPress={() => {
              setReady(false);
              retry((n) => n + 1);
              setMode(null);
            }}
          >
            <Text style={{ fontWeight: "700" }}>‹ Return to FuelSOS</Text>
          </Pressable>
          {fallback()}
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  loading: {
    position: "absolute",
    bottom: 25,
    left: 16,
    padding: 14,
    backgroundColor: "#fff1ef",
    borderRadius: 12,
  },
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "#fff",
  },
  back: { padding: 16, backgroundColor: "#fff3e8" },
});
