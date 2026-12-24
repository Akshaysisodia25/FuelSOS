import { createRoot } from "react-dom/client";
import App from "../../src/App.jsx";
import { Extras } from "./context.js";
import { Experience, Garage, Meter } from "./Experience.jsx";
import "leaflet/dist/leaflet.css";
import "../../src/main.css";
import "../../src/interaction.css";
import "./style.css";

createRoot(document.getElementById("root")).render(
  <Extras.Provider value={{ Garage, Meter }}>
    <App Experience={Experience} />
  </Extras.Provider>,
);
