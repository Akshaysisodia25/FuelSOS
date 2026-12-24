import { services } from "../../src/catalog.js";

// Shared by the V4 renderer and its preview server. Keep URLs stable for open tabs.
export const serviceIcons = services.map((_, index) => ({
  file: `service${index}.webp`,
  url: `/v4-service${index}.webp`,
}));

// Keys correspond to the stable demo IDs in demoOffers, independent of ranking.
// Highway Assist uses the flatbed, City Roadside the mechanic.
export const providerImages = {
  shop1: { file: "shop1.webp", url: "/v4-north-garage.webp" },
  shop2: { file: "shop3.webp", url: "/v4-city-roadside.webp" },
  shop3: { file: "shop2.webp", url: "/v4-highway-assist.webp" },
};
