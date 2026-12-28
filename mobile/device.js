import * as Location from "expo-location";
import * as N from "expo-notifications";
import * as Secure from "expo-secure-store";
import * as Auth from "expo-local-authentication";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export const read = Secure.getItemAsync,
  save = Secure.setItemAsync;
export async function unlock() {
  const result = await Auth.authenticateAsync({
    promptMessage: "Unlock FuelSOS history",
    fallbackLabel: "Use screen lock",
  });
  if (!result.success)
    throw Error(
      "Unlock cancelled or unavailable. Set up a screen lock and try again.",
    );
}
export async function position() {
  if (!(await Location.requestForegroundPermissionsAsync()).granted)
    throw Error(
      "Location permission denied. Select your pickup area manually.",
    );
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return coords;
}
const channelId = "demo-rescue";
export async function alerts(enabled) {
  if (enabled) {
    await N.setNotificationChannelAsync(channelId, {
      name: "Simulated bookings",
      // SDK 58 re-exports this enum through NotificationChannelManager.types.
      // eslint-disable-next-line import/namespace
      importance: N.AndroidImportance.DEFAULT,
    });
    if (!(await N.requestPermissionsAsync()).granted)
      throw Error("Enable notifications in Android settings first.");
  } else await N.cancelAllScheduledNotificationsAsync();
  await save("alerts", String(enabled));
}
export async function notify(op, record) {
  if ((await read("alerts")) !== "true") return;
  await N.cancelAllScheduledNotificationsAsync();
  const send = (body, seconds) =>
    N.scheduleNotificationAsync({
      content: { title: "FuelSOS · Simulation", body },
      trigger: seconds
        ? {
            type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
            channelId,
          }
        : { channelId },
    });
  if (op === "approve") {
    await send("Simulated booking confirmed. No real dispatch.");
    await send(
      "Demo arrival time reached. Open FuelSOS to check the status.",
      Math.max(1, Math.ceil((record.arrival - Date.now()) / 1000)),
    );
  } else
    await send(
      op === "finish"
        ? "Demo completed. View your receipt in History."
        : "Simulation cancelled.",
    );
}
