import { useEffect, useMemo, useRef, useState } from "react";

import RunTicket from "./RunTicket";
import "../assets/CSS/RunPassPreview.css";

// Live preview of the Let's Run entry pass (the real <RunTicket /> component, so it can never
// drift from the pass guests get) shown next to the image uploads in Create / Edit Event (tab 2).
// It uses the picked (not yet saved) files, else the images the event already has, else the
// website defaults, with sample guest data.
//
//   imageEdits { [key]: { file: File | null, removed: boolean } }
//   existing   { [key]: url }   (what the event already has, edit mode)

// picked file -> temporary url; removed -> ""; else the saved url
const useImageSrc = (edit, existingUrl) => {
  const file = edit?.file || null;
  const removed = Boolean(edit?.removed);
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => objectUrl && URL.revokeObjectURL(objectUrl), [objectUrl]);
  return objectUrl || (removed ? "" : existingUrl || "");
};

// Fake QR (only to fill the place of the real one in the preview), as an <img> data url
const SAMPLE_QR = (() => {
  const size = 21;
  const finder = (x, y) => (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
  let cells = "";
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let on;
      if (finder(x, y)) {
        const fx = x < 7 ? x : x - (size - 7);
        const fy = y < 7 ? y : y - (size - 7);
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else {
        on = ((x * 7 + y * 13 + x * y) % 5) < 2;
      }
      if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${size}" fill="#fff"/><g fill="#111">${cells}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
})();

const VIEWS = {
  phone: { label: "Phone", width: 400 },
  desktop: { label: "Desktop", width: 1000 },
};

export default function RunPassPreview({
  imageEdits = {},
  existing = {},
  title = "",
  venueName = "",
  address = "",
}) {
  const [view, setView] = useState("phone");
  const frameRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState(700);
  const naturalWidth = VIEWS[view].width;

  const bgDesktop = useImageSrc(imageEdits.passBgDesktop, existing.passBgDesktop);
  const bgMobile = useImageSrc(imageEdits.passBgMobile, existing.passBgMobile);

  // same rule as the real pass: mobile empty -> the desktop picture; nothing -> website default
  const invite = useMemo(
    () => ({
      invitationId: "12345678",
      guestName: "Sample Guest",
      mobileNumber: "9876543210",
      numberOfGuests: 2,
      isUsed: false,
      qrImage: SAMPLE_QR,
      event: {
        title: title || "Let's Run",
        date: "29th November 2026",
        time: "6:00 AM",
        venueName: venueName || "Sample Venue",
        address: address || "Sample address, City",
        passBackground: { desktop: bgDesktop, mobile: bgMobile },
      },
    }),
    [title, venueName, address, bgDesktop, bgMobile]
  );

  // scale the real-size pass down to the width of the preview box
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === "undefined") return undefined;
    const update = () => setScale(Math.min(1, frame.clientWidth / naturalWidth) || 1);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [naturalWidth]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setInnerHeight(inner.offsetHeight));
    ro.observe(inner);
    setInnerHeight(inner.offsetHeight);
    return () => ro.disconnect();
  }, [view]);

  return (
    <div className="runPassPreview">
      <div className="runPassPreview__tabs" role="tablist" aria-label="Preview size">
        {Object.entries(VIEWS).map(([key, v]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={view === key}
            className={`runPassPreview__tab ${view === key ? "runPassPreview__tab--active" : ""}`}
            onClick={() => setView(key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div ref={frameRef} className="runPassPreview__frame" style={{ height: innerHeight * scale }}>
        <div
          ref={innerRef}
          className="runPassPreview__inner"
          style={{ width: naturalWidth, transform: `scale(${scale})` }}
        >
          <RunTicket invite={invite} preview={view} />
        </div>
      </div>
      <p className="runPassPreview__hint">Sample data. Updates as soon as you pick an image.</p>
    </div>
  );
}