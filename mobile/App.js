import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Text,
  View,
  Pressable,
  ScrollView,
  Image,
  Platform,
  TextInput,
  StyleSheet as S,
  Alert,
  Linking,
  Modal,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { services } from "./shared/src/catalog";
import { places } from "./shared/src/places";
import { infer, compare, scenarios, findings } from "./shared/lab/v6/logic";
import { HeaderLogo } from "./Intro";
import Website from "./Website";
import City from "./City.js";
import Profile from "./Profile";
import { position, read, save, notify } from "./device";
import { nearest, history } from "./records";
const icons = [
  require("./shared/lab/v4/icons/service0.webp"),
  require("./shared/lab/v4/icons/service1.webp"),
  require("./shared/lab/v4/icons/service2.webp"),
  require("./shared/lab/v4/icons/service3.webp"),
  require("./shared/lab/v4/icons/service4.webp"),
  require("./shared/lab/v4/icons/service5.webp"),
  require("./shared/lab/v4/icons/service6.webp"),
  require("./shared/lab/v4/icons/service7.webp"),
  require("./shared/lab/v4/icons/service8.webp"),
];
const labels = [
  "Fuel delivery",
  "Towing",
  "Flat tyre",
  "Battery",
  "Breakdown",
  "Lockout",
  "EV help",
  "Recovery",
  "Servicing",
];
const vehicles = ["Car", "Motorcycle", "SUV", "Truck", "Electric"];
const origin = "https://fuelsos-v6-demo.vercel.app";
async function request(op, args) {
  const native = Platform.OS !== "web";
  const abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), 15000);
  try {
    const r = await fetch((native ? origin : "") + "/api/v6", {
      method: "POST",
      signal: abort.signal,
      headers: {
        "Content-Type": "application/json",
        "X-FuelSOS": "simulation",
        ...(native ? { Origin: origin } : {}),
      },
      body: JSON.stringify({ ...args, op }),
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.error || "Simulator unavailable");
    return data;
  } finally {
    clearTimeout(timer);
  }
}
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
function Options({ items, index, change }) {
  return (
    <View style={s.wrap}>
      {items.map((item, i) => (
        <Tap
          key={item}
          selected={i === index}
          style={[s.chip, index === i && s.selected]}
          onPress={() => change(i)}
        >
          <Text style={[s.bold, index === i && s.orange]}>{item}</Text>
        </Tap>
      ))}
    </View>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.safe}>
        <StatusBar style="dark" />
        <Website
          fallback={() => <Rescue />}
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
          {mode === "sos" ? (
            <>
              <Text style={s.heading}>Emergency help</Text>
              <Text style={s.meta}>
                {findings[7]} The dialler opens a real number.
              </Text>
              <Button
                title="Open dialler for 112"
                action={() =>
                  Linking.openURL("tel:112").catch(() =>
                    Alert.alert("Dial 112 manually"),
                  )
                }
              />
            </>
          ) : (
            <Profile mode={mode} Button={Button} />
          )}
          <Button quiet title="Close" action={close} />
        </View>
      </View>
    </Modal>
  );
}
function Rescue() {
  const [gps, gpsNote] = useState("");
  async function detect() {
    gpsNote("Locating…");
    try {
      const index = nearest(await position());
      gpsNote("Nearest demo area · " + places[index][0]);
      locate(index);
    } catch (e) {
      gpsNote(e.message);
    }
  }
  const [location, locate] = useState(0),
    [vehicle, drive] = useState(0),
    [side, direction] = useState(0),
    [service, choose] = useState(null),
    [symptom, type] = useState(""),
    [dialog, show] = useState(""),
    [session, update] = useState(null),
    [error, report] = useState(""),
    [busy, wait] = useState(false),
    [now, tick] = useState(Date.now);
  const scroll = useRef(null),
    lock = useRef(false);
  const c = session?.record,
    guess = infer(symptom),
    trip = { location, vehicle: vehicles[vehicle], service, side, part: 0 },
    offers = service === null ? [] : compare(trip);
  function top() {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function select(n) {
    choose(n);
    report("");
    top();
  }
  async function run(op, provider) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    report("");
    try {
      const data = await request(
        op,
        op === "create"
          ? { ...trip, provider }
          : { key: session.key, rev: c.rev },
      );
      const record = data.record || c;
      if (
        record?.departed &&
        (op !== "read" || record.state !== c?.state) &&
        !(op === "leave" && c.state === "Completed")
      ) {
        try {
          const rows = JSON.parse((await read("rides")) || "[]");
          await save(
            "rides",
            JSON.stringify(
              history(rows, record, data.closed ? "Cancelled" : record.state),
            ),
          );
        } catch {
          report("Could not save device history.");
        }
        if (["approve", "finish", "leave"].includes(op))
          notify(op, record).catch(() =>
            report("Android reminders unavailable."),
          );
      }
      if (data.closed) {
        update(null);
        select(null);
        type("");
      } else {
        update({ ...data, key: data.key || session?.key });
        if (op === "approve") tick(data.record.departed);
        top();
      }
    } catch (e) {
      report(e.message || "Connection lost. Try again.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const refresh = useEffectEvent(() => run("read"));
  useEffect(() => {
    if (c?.state !== "En route" || error) return;
    const interval = setInterval(() => {
      const t = Date.now();
      tick(t);
      if (t >= c.arrival) {
        clearInterval(interval);
        refresh();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [c, error]);
  const remaining = c ? Math.max(0, Math.ceil((c.arrival - now) / 1000)) : 0;
  return (
    <View style={s.page}>
      <View style={s.bar}>
        <HeaderLogo />
        <Tap style={{ paddingVertical: 12 }} onPress={() => show("history")}>
          <Text style={s.tileText}>History</Text>
        </Tap>
        <Tap style={{ paddingVertical: 12 }} onPress={() => show("account")}>
          <Text style={s.tileText}>Account</Text>
        </Tap>
        <Tap style={s.sos} onPress={() => show("sos")}>
          <Text style={[s.bold, { color: "#ae251c" }]}>SOS 112</Text>
        </Tap>
      </View>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
      >
        <Text style={s.note}>
          SIMULATION ONLY · NO REAL DISPATCH OR PAYMENT
        </Text>
        {!c && (
          <Tap disabled={busy} style={s.row} onPress={() => show("location")}>
            <View>
              <Text style={s.bold}>{places[location][0]} ▾</Text>
              <Text style={s.meta}>Yamunanagar, Haryana</Text>
            </View>
            <Text style={s.orange}>Change</Text>
          </Tap>
        )}
        {service === null ? (
          <>
            <City
              pick={(id) => (id === "garage" ? show("garage") : select(id))}
            />
            <TextInput
              accessibilityLabel="Describe your issue"
              placeholder="Try “Bike start nahi ho rahi”"
              placeholderTextColor="#746e67"
              style={s.input}
              maxLength={180}
              value={symptom}
              onChangeText={type}
            />
            {!!symptom.trim() &&
              (guess < 0 ? (
                <Text style={s.meta}>
                  No clear match. Select a service below.
                </Text>
              ) : (
                <View style={s.card}>
                  <Text style={s.meta}>{findings[guess]}</Text>
                  <Button
                    title={"View " + services[guess][0]}
                    action={() => select(guess)}
                  />
                </View>
              ))}
            <Text style={s.heading}>What do you need?</Text>
            <View style={s.grid}>
              {labels.map((label, i) => (
                <Tap key={label} style={s.tile} onPress={() => select(i)}>
                  <Image source={icons[i]} style={s.icon} />
                  <Text style={s.tileText}>{label}</Text>
                </Tap>
              ))}
            </View>
          </>
        ) : !c ? (
          <>
            <Button
              title="‹  All services"
              action={() => select(null)}
              quiet
              disabled={busy}
            />
            <View style={s.row}>
              <Text style={[s.title, { flex: 1 }]}>{services[service][0]}</Text>
              <Image source={icons[service]} style={s.icon} />
            </View>
            <Text style={s.meta}>
              {service === 0
                ? "Demo quote includes one litre of petrol."
                : service === 8
                  ? "Immediate maintenance quote preview only. Scheduling is available on the website."
                  : findings[service]}
            </Text>
            <Text style={s.bold}>Vehicle</Text>
            <Options
              items={vehicles}
              index={vehicle}
              change={(i) => {
                if (!busy) drive(i);
              }}
            />
            <Text style={s.bold}>Road direction</Text>
            <Options
              items={scenarios}
              index={side}
              change={(i) => {
                if (!busy) direction(i);
              }}
            />
            <Text style={s.heading}>Simulated providers</Text>
            {offers.map((o, i) => (
              <Tap
                disabled={busy}
                key={o.id}
                style={[s.card, i === 0 && s.selected]}
                onPress={() => run("create", o.id)}
              >
                {i === 0 && <Text style={s.note}>RECOMMENDED</Text>}
                <View style={s.row}>
                  <Text style={s.bold}>{o.name.replace("Demo · ", "")}</Text>
                  <Text style={s.bold}>₹{o.total} ›</Text>
                </View>
                <Text style={s.meta}>
                  {o.km} km · {o.eta} min · Trust {o.trust}/100
                </Text>
              </Tap>
            ))}
          </>
        ) : (
          <>
            <Text style={s.title}>
              {c.state === "Quote" ? "Confirm estimate" : c.state}
            </Text>
            <View style={s.card}>
              <Image source={icons[c.service]} style={s.icon} />
              <Text style={s.heading}>{services[c.service][0]}</Text>
              <Text style={s.bold}>{c.offer.name}</Text>
              <Text style={s.meta}>
                {places[c.location][0]} · {c.vehicle} · {c.offer.km} km
              </Text>
              {c.state === "En route" && (
                <>
                  <Text style={s.bold}>{remaining}s left in demo</Text>
                  <View style={s.track}>
                    <View
                      style={[
                        s.fill,
                        {
                          width:
                            Math.max(
                              0,
                              Math.min(100, (1 - remaining / 30) * 100),
                            ) + "%",
                        },
                      ]}
                    />
                  </View>
                </>
              )}
              {Object.entries({
                Service: c.offer.base,
                Travel:
                  c.offer.total -
                  c.offer.base -
                  c.offer.materials -
                  c.offer.toll,
                Toll: c.offer.toll,
                "Petrol · 1 L": c.offer.materials,
                Total: c.offer.total,
              })
                .filter(([, v]) => v > 0)
                .map(([k, v]) => (
                  <View style={s.row} key={k}>
                    <Text style={s.meta}>{k}</Text>
                    <Text style={s.bold}>₹{v}</Text>
                  </View>
                ))}
            </View>
            <Text style={s.meta}>
              Temporary demo. No money changes hands. Sessions may reset.
            </Text>
            {c.state === "Quote" && (
              <Button
                title="Approve simulated booking"
                action={() => run("approve")}
                disabled={busy}
              />
            )}
            {c.state === "Arrived" && (
              <Button
                title="Complete simulation"
                action={() => run("finish")}
                disabled={busy}
              />
            )}
            {c.state !== "Completed" && (
              <Button
                title="Refresh status"
                action={() => run("read")}
                disabled={busy}
                quiet
              />
            )}
            <Button
              title={
                c.state === "Completed"
                  ? "Back to services"
                  : "Cancel simulation"
              }
              action={() => run("leave")}
              disabled={busy}
              quiet
            />
          </>
        )}
        {busy && (
          <Text accessibilityLiveRegion="polite">Updating simulation…</Text>
        )}
        {!!error && (
          <View style={s.card}>
            <Text accessibilityRole="alert">{error}</Text>
            {c && (
              <Button
                title="Exit on this device"
                quiet
                action={() => {
                  update(null);
                  select(null);
                }}
              />
            )}
          </View>
        )}
      </ScrollView>
      <Modal
        visible={!!dialog}
        transparent
        animationType="fade"
        onRequestClose={() => show("")}
      >
        <View style={s.cover}>
          <View style={[s.sheet, { maxHeight: "92%" }]}>
            {dialog === "account" || dialog === "history" ? (
              <Profile mode={dialog} Button={Button} />
            ) : dialog === "garage" ? (
              <>
                <Text style={s.heading}>Your vehicle</Text>
                <Options items={vehicles} index={vehicle} change={drive} />
              </>
            ) : dialog === "location" ? (
              <>
                <Text style={s.heading}>Pickup area</Text>
                <Text style={s.meta}>
                  Use GPS once to select the nearest demo area. Exact
                  coordinates stay on your phone.
                </Text>
                <Button
                  title="Use current location"
                  disabled={gps === "Locating…"}
                  action={detect}
                />
                {!!gps && <Text>{gps}</Text>}
                <Options
                  items={places.map((p) => p[0])}
                  index={location}
                  change={(i) => {
                    gpsNote("");
                    locate(i);
                    show("");
                  }}
                />
              </>
            ) : (
              <>
                <Text style={s.heading}>Emergency help</Text>
                <Text style={s.meta}>
                  {findings[7]} The dialler opens a real number.
                </Text>
                <Button
                  title="Open dialler for 112"
                  action={() =>
                    Linking.openURL("tel:112").catch(() =>
                      Alert.alert("Dial 112 manually"),
                    )
                  }
                />
              </>
            )}
            <Button quiet title="Close" action={() => show("")} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
const s = S.create({
  safe: { flex: 1, backgroundColor: "#faf9f7" },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 570,
    alignSelf: "center",
    backgroundColor: "white",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#efede8",
  },
  sos: { backgroundColor: "#fff1ef", padding: 12, borderRadius: 12 },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
    paddingBottom: 50,
  },
  note: {
    color: "#984100",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  meta: { color: "#605d59", fontSize: 14, lineHeight: 21 },
  bold: { fontWeight: "700", fontSize: 15, color: "#1a1917" },
  orange: { color: "#ae4100", fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  heading: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  title: { fontSize: 25, fontWeight: "800", letterSpacing: -0.8 },
  banner: { borderRadius: 18, overflow: "hidden", backgroundColor: "#faf6ee" },
  city: { width: "100%", height: 121, resizeMode: "cover" },
  caption: { padding: 14, gap: 3 },
  input: {
    backgroundColor: "#f7f7f6",
    borderRadius: 13,
    padding: 14,
    fontSize: 16,
    color: "#191919",
    borderWidth: 1,
    borderColor: "#e6e4df",
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#eae7e3",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  tile: {
    width: "31.5%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#faf9f7",
    borderRadius: 15,
    paddingVertical: 10,
    gap: 5,
  },
  icon: { height: 64, width: 72, resizeMode: "contain" },
  tileText: { fontSize: 13, fontWeight: "600", textAlign: "center" },
  card: {
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#eae7e3",
  },
  selected: { backgroundColor: "#fff6ed", borderColor: "#f97316" },
  btn: {
    padding: 16,
    borderRadius: 13,
    backgroundColor: "#232220",
    alignItems: "center",
  },
  soft: { backgroundColor: "#f5f4f1" },
  track: { height: 8, borderRadius: 6, backgroundColor: "#eee" },
  fill: { height: 8, borderRadius: 6, backgroundColor: "#f97316" },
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
