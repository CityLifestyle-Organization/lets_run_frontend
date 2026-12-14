// One brand for the whole Let's Run site: tab title + favicon.
// The icon is the bundled Let's Run PNG (transparent background), so it never depends on /public.
import faviconUrl from "../assets/images/run/lets-run-favicon.png";

const TITLE = "Let's Run";

export const updateSiteMeta = () => {
  document.title = TITLE;

  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((el) => el.remove());
  [
    { rel: "icon", type: "image/png" },
    { rel: "shortcut icon", type: "image/png" },
    { rel: "apple-touch-icon" },
  ].forEach((attrs) => {
    const link = document.createElement("link");
    Object.entries(attrs).forEach(([key, value]) => link.setAttribute(key, value));
    link.setAttribute("href", faviconUrl);
    document.head.appendChild(link);
  });
};