import React from "react";
import { Modal, Pressable, StyleSheet as S, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Website from "./Website";
import Profile from "./Profile";
function Tap({ children, onPress, style, disabled = false, selected }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        { opacity: disabled ? 0.45 : pressed ? 0.65 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}
function Button({ title, action, quiet, disabled }) {
  return (
    <Tap disabled={disabled} style={[s.btn, quiet && s.soft]} onPress={action}>
      <Text style={[s.bold, !quiet && { color: "white" }]}>{title}</Text>
    </Tap>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.safe}>
        <StatusBar style="dark" />
        <Website
          tools={(mode, close) => <DeviceTools mode={mode} close={close} />}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
function DeviceTools({ mode, close }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={s.cover}>
        <View style={[s.sheet, { maxHeight: "92%" }]}>
          <Profile mode={mode} Button={Button} />
          <Button quiet title="Close" action={close} />
        </View>
      </View>
    </Modal>
  );
}
const s = S.create({
  safe: { flex: 1, backgroundColor: "#faf9f7" },
  bold: { fontWeight: "700", fontSize: 15, color: "#1a1917" },
  btn: {
    padding: 16,
    borderRadius: 13,
    backgroundColor: "#232220",
    alignItems: "center",
  },
  soft: { backgroundColor: "#f5f4f1" },
  cover: {
    flex: 1,
    backgroundColor: "#0007",
    justifyContent: "center",
    padding: 20,
  },
  sheet: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 450,
    padding: 22,
    borderRadius: 20,
    gap: 18,
    backgroundColor: "white",
  },
});
