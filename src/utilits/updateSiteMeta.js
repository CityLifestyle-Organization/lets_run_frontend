// Tab title + favicon per route.
//  - Home page ("/")  -> City Lifestyle favicon + title
//  - every other page -> Let's Run favicon + title
// Both icons are bundled PNGs (transparent background), so they never depend on /public.
import runFaviconUrl from "../assets/images/run/lets-run-favicon.png";
import cityFaviconUrl from "../assets/images/logo/city-lifestyle-favicon.png";

const RUN_TITLE = "Let's Run";
const CITY_TITLE = "City Lifestyle";

export const updateSiteMeta = (pathname = window.location.pathname) => {
  const path = String(pathname).replace(/\/+$/, "") || "/";
  const isHome = path === "/";

  document.title = isHome ? CITY_TITLE : RUN_TITLE;
  const faviconUrl = isHome ? cityFaviconUrl : runFaviconUrl;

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