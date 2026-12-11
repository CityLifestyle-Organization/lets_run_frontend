import { createRoot } from "react-dom/client";
import "./styles.js";
import App from "./App.jsx";
import { Provider } from "react-redux";
import { store } from "./redux/store.js";
import { initAutoCapitalize } from "./utilits/autoCapitalize.js";
import { initSelectArrow } from "./utilits/selectArrow.js";
import faviconUrl from "./assets/images/run/lets-run-favicon.png";

// Browser tab icon = the Let's Run logo (replaces whatever index.html / public/ links to).
const setFavicon = (href) => {
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((el) => el.remove());
  [
    { rel: "icon", type: "image/png" },
    { rel: "shortcut icon", type: "image/png" },
    { rel: "apple-touch-icon" },
  ].forEach((attrs) => {
    const link = document.createElement("link");
    Object.entries(attrs).forEach(([key, value]) => link.setAttribute(key, value));
    link.setAttribute("href", href);
    document.head.appendChild(link);
  });
};
setFavicon(faviconUrl);

initAutoCapitalize();
initSelectArrow();

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <App />
  </Provider>
);
