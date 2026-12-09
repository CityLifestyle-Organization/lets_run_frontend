// One brand for the whole Let's Run site: tab title + favicon.
// PNG with a transparent background (a JPG always shows a white box). ?v= forces browsers to drop the old cached icon.
const FAVICON = "/favicon-192.png?v=2";
const TITLE = "Let's Run";

export const updateSiteMeta = () => {
  document.title = TITLE;

  let favicon = document.querySelector('link[rel="icon"]');
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.rel = "icon";
    document.head.appendChild(favicon);
  }
  favicon.type = "image/png";
  favicon.href = FAVICON;
};
