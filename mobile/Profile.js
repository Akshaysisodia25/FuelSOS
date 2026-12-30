import React, { useState, useEffect } from "react";
import {
  Text,
  TextInput,
  View,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { alerts, unlock, read } from "./device";
import { services } from "./shared/src/catalog";
import { places } from "./shared/src/places";
const origin = "https://fuelsos-v6-demo.vercel.app";
async function api(action, data = {}) {
  const native = Platform.OS !== "web";
  const r = await fetch((native ? origin : "") + "/api/" + action, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-FuelSOS": "simulation",
      ...(native ? { Origin: origin } : {}),
    },
    body: JSON.stringify(data),
  });
  const out = await r.json();
  if (!r.ok) throw Error(out.error || "Sign in unavailable");
  return out;
}
const input = {
  padding: 13,
  borderRadius: 12,
  backgroundColor: "#f4f4f3",
  fontSize: 16,
  color: "#161616",
};
export default function Profile({ mode, Button }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [account, setAccount] = useState(null),
    [error, report] = useState(""),
    [busy, wait] = useState(false),
    [enabled, setEnabled] = useState(false),
    [rows, setRows] = useState(null);
  async function run(fn) {
    wait(true);
    report("");
    try {
      await fn();
    } catch (e) {
      report(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    let live = true;
    if (mode === "account")
      api("state")
        .then((v) => {
          if (live) setAccount(v.user);
        })
        .catch(() => {});
    read("alerts")
      .then((v) => {
        if (live) setEnabled(v === "true");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [mode]);
  function auth(op) {
    run(async () => {
      await api(op, { email: email.trim(), password, role: "customer" });
      setPassword("");
      setAccount(op === "logout" ? null : (await api("state")).user);
    });
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 12 }}
    >
      <Text style={{ fontWeight: "800", fontSize: 23 }}>
        {mode === "history"
          ? "Booking history"
          : mode === "alerts"
            ? "Android alerts"
            : "My account"}
      </Text>
      {mode === "history" ? (
        <>
          <Text>
            Last 9 simulated bookings on this{" "}
            {Platform.OS === "web" ? "browser tab" : "device, across accounts"}.
            No GPS coordinates saved.
          </Text>
          {!rows ? (
            <Button
              title={
                Platform.OS === "web"
                  ? "Show history"
                  : "Unlock with screen lock"
              }
              disabled={busy}
              action={() =>
                run(async () => {
                  await unlock();
                  setRows(JSON.parse((await read("rides")) || "[]"));
                })
              }
            />
          ) : !rows.length ? (
            <Text>No bookings yet.</Text>
          ) : (
            rows.map((item) => (
              <View
                key={item.id}
                style={{
                  gap: 4,
                  backgroundColor: "#f7f6f2",
                  padding: 14,
                  borderRadius: 12,
                }}
              >
                <Text style={{ fontWeight: "700" }}>
                  {services[item.service][0]} · ₹{item.total}
                </Text>
                <Text>
                  {item.name} · {item.vehicle}
                </Text>
                <Text>
                  {places[item.location][0]} · {item.state}
                </Text>
                <Text>{new Date(item.at).toLocaleString()}</Text>
              </View>
            ))
          )}
        </>
      ) : (
        <>
          {mode !== "alerts" && (
            <>
              <Text>
                Temporary V6 account. Use a test email and a unique demo
                password. Accounts can reset.
              </Text>
              {account ? (
                <>
                  <Text>{account.email}</Text>
                  <Button
                    title="Sign out"
                    disabled={busy}
                    action={() => auth("logout")}
                  />
                </>
              ) : (
                <>
                  <TextInput
                    accessibilityLabel="Email"
                    style={input}
                    placeholder="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                  <TextInput
                    accessibilityLabel="Password"
                    style={input}
                    placeholder="Password · 12+ characters"
                    secureTextEntry
                    maxLength={128}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <Button
                    title="Sign in"
                    disabled={busy}
                    action={() => auth("login")}
                  />
                  <Button
                    quiet
                    title="Create demo account"
                    disabled={busy}
                    action={() => auth("register")}
                  />
                </>
              )}
            </>
          )}
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: enabled }}
            disabled={busy}
            onPress={() =>
              run(async () => {
                await alerts(!enabled);
                setEnabled(!enabled);
              })
            }
            style={{
              padding: 14,
              backgroundColor: "#fff2e6",
              borderRadius: 12,
            }}
          >
            <Text style={{ fontWeight: "700" }}>
              Booking alerts · {enabled ? "On" : "Off"}
            </Text>
            <Text>Local Android reminders only</Text>
          </Pressable>
        </>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: "#a12416" }}>
          {error}
        </Text>
      )}
    </ScrollView>
  );
}
