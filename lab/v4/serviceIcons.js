import { services } from "../../src/catalog.js";

// Shared by the V4 renderer and its preview server. Keep URLs stable for open tabs.
export const serviceIcons = services.map((_, index) => ({
  file: `service${index}.webp`,
  url: `/v4-service${index}.webp`,
}));
