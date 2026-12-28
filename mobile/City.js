import React, { memo, useRef, useState, useEffect } from "react";
import { Image, Platform, View, Text, useWindowDimensions } from "react-native";
import { WebView } from "react-native-webview";
import html from "./shared/world";
const source = { html };
const style = { width: "100%", height: 330, backgroundColor: "#ece4d6" };
export default memo(function City({ pick }) {
  const width=Math.min(useWindowDimensions().width,570);
  const frame = useRef(null);
  const [failed, fail] = useState(false);
  function message(value) {
    if (value === "fallback") fail(true);
    if (["0", "1", "4", "6", "garage"].includes(String(value)))
      pick(value === "garage" ? "garage" : Number(value));
  }
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const listener = (e) => {
      if (e.source === frame.current?.contentWindow) message(e.data?.fuelWorld);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  });
  return (
    <View style={{ marginHorizontal: -18 }}>
      {failed ? (
        <Image
          source={require("./shared/lab/v5/district.webp")}
          style={style}
        />
      ) : Platform.OS === "web" ? (
        <iframe
          title="Explore FuelSOS"
          ref={frame}
          sandbox="allow-scripts"
          srcDoc={html.replace("<style>", "<style>.vPanel{display:none}html{width:"+width+"px!important;height:330px!important;position:relative}")}
          style={{ ...style, border: 0 }}
        />
      ) : (
        <WebView
          source={source}
          style={style}
          containerStyle={{ height: 330, flex: 0 }}
          androidLayerType="hardware"
          scrollEnabled={false}
          allowFileAccess={false}
          originWhitelist={["*"]}
          onShouldStartLoadWithRequest={({ url }) =>
            url === "about:blank" || url.startsWith("data:text/html")
          }
          onError={() => fail(true)}
          onRenderProcessGone={() => fail(true)}
          onMessage={(e) => message(e.nativeEvent.data)}
        />
      )}
      <Text
        style={{
          position: "absolute",
          bottom: 14,
          left: 10,
          color: "white",
          backgroundColor: "#182124dc",
          fontSize: 11,
          padding: 8,
          borderRadius: 9,
        }}
      >
        {failed ? "Illustrative city" : "3D demo · Drag"}
      </Text>
    </View>
  );
});
