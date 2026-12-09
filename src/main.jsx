import { createRoot } from "react-dom/client";
import "./styles.js";
import App from "./App.jsx";
import { Provider } from "react-redux";
import { store } from "./redux/store.js";
import { initAutoCapitalize } from "./utilits/autoCapitalize.js";
import { initSelectArrow } from "./utilits/selectArrow.js";

initAutoCapitalize();
initSelectArrow();

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <App />
  </Provider>
);
