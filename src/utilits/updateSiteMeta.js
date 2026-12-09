// One brand for the whole Let's Run site: tab title + favicon.
const FAVICON = "/favicon.jpg";
const TITLE = "Let's Run";

export const updateSiteMeta = () => {
  document.title = TITLE;

  let favicon = document.querySelector('link[rel="icon"]');
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.rel = "icon";
    document.head.appendChild(favicon);
  }
  favicon.type = "image/jpeg";
  favicon.href = FAVICON;
};
