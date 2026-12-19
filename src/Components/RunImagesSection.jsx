import { useEffect, useMemo, useRef, useState } from "react";
import { FaTicketAlt, FaUpload } from "react-icons/fa";
import { showError } from "../utilits/toast";
import runLogo from "../assets/images/run/lets-run-black.png";
import defaultBgDesktop from "../assets/images/run/bg-desktop.jpg";
import defaultBgMobile from "../assets/images/run/bg-mobile.jpg";

// Let's Run backgrounds of ONE event (Create / Edit Event).
//   Public form  (/lets-run)          -> desktop + mobile background
//   Entry pass   (/ticket?qr=...)     -> desktop + mobile background
// Every image is optional: empty = the website's default background.
// Mobile empty = the desktop image is used on phones too.
//
// Controlled by CreateEvent.jsx:
//   value    { [key]: { file: File | null, removed: boolean } }
//   existing { [key]: url }   (what the event already has, edit mode)
//   onChange(key, { file, removed })
const ACCEPTED = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const MAX_MB = 5;
const SERVER_MAX_WIDTH = 1920; // the server shrinks wider images to this width

const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const RUN_IMAGE_KEYS = ["formBgDesktop", "formBgMobile", "passBgDesktop", "passBgMobile", "rsvpLogo"];

const GROUPS = [
  {
    title: "Let's Run page background",
    hint: "Shown behind the registration form (/lets-run).",
    fields: [
      { key: "formBgDesktop", label: "Desktop", size: "e.g. 1920 x 1080", shape: "wide" },
      { key: "formBgMobile", label: "Mobile", size: "e.g. 1080 x 1920", shape: "tall" },
    ],
  },
  {
    title: "Pass background",
    preview: "pass",
    hint: "Shown behind the entry pass people get on WhatsApp (/ticket).",
    fields: [
      { key: "passBgDesktop", label: "Desktop", size: "e.g. 1920 x 1080", shape: "wide" },
      { key: "passBgMobile", label: "Mobile", size: "e.g. 1080 x 1920", shape: "tall" },
    ],
  },
  {
    title: "Yes / No page logo",
    hint: "Logo at the top of the attendance reminder page (/rsvp). Empty = the Let's Run logo. Transparent PNG works best.",
    fields: [{ key: "rsvpLogo", label: "Logo", size: "e.g. 600 x 450 PNG", shape: "logo" }],
  },
];

function ImageBox({ field, state, existingUrl, onChange }) {
  const inputRef = useRef(null);
  const file = state?.file || null;
  const removed = Boolean(state?.removed);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const shown = previewUrl || (!removed && existingUrl) || "";

  // real pixel size of the image that is shown (read from the image itself)
  const [dims, setDims] = useState(null);
  useEffect(() => setDims(null), [shown]);
  const handleLoad = (e) => setDims({ w: e.target.naturalWidth, h: e.target.naturalHeight });

  const handlePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!ACCEPTED.includes(picked.type)) {
      e.target.value = "";
      showError("Please upload a valid image file (PNG, JPG, JPEG, or WEBP)");
      return;
    }
    if (picked.size > MAX_MB * 1024 * 1024) {
      e.target.value = "";
      showError(`Image is too large. Maximum ${MAX_MB} MB.`);
      return;
    }
    onChange(field.key, { file: picked, removed: false });
  };

  const handleRemove = () => {
    if (inputRef.current) inputRef.current.value = "";
    // a new, not yet saved file -> just drop it; a saved image -> mark for removal
    onChange(field.key, { file: null, removed: Boolean(existingUrl) });
  };

  return (
    <div className="runImages__item">
      <span className="runImages__itemLabel">
        {field.label} <em>{field.size}</em>
      </span>

      <div className="runImages__row">
      <label className={`runImages__box runImages__box--${field.shape}`}>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          className="createEvent__uploadInput"
          onChange={handlePick}
        />
        {shown ? (
          <img src={shown} alt={`${field.label} preview`} className="runImages__img" onLoad={handleLoad} />
        ) : (
          <span className="runImages__empty">
            <FaUpload className="createEvent__uploadIcon" />
            <small>Default</small>
          </span>
        )}
      </label>

      {shown && (
        <div className="runImages__info">
          <span className={`runImages__badge ${file ? "runImages__badge--new" : ""}`}>{file ? "New" : "Saved"}</span>
          {dims ? (
            <strong>
              {dims.w} &times; {dims.h} px
            </strong>
          ) : (
            <strong>...</strong>
          )}
          {file && <span>{formatBytes(file.size)}</span>}
          {file && dims && dims.w > SERVER_MAX_WIDTH && <em>saved at {SERVER_MAX_WIDTH} px wide</em>}
        </div>
      )}
      </div>

      <div className="createEvent__uploadActions">
        <button
          type="button"
          className="createEvent__uploadActionBtn createEvent__uploadActionBtn--change"
          onClick={() => inputRef.current?.click()}
        >
          {shown ? "Change" : "Upload"}
        </button>
        {shown && (
          <button
            type="button"
            className="createEvent__uploadActionBtn createEvent__uploadActionBtn--remove"
            onClick={handleRemove}
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

// image that is currently chosen for one key: the new file, else the saved url
function useShownImage(state, existingUrl) {
  const file = state?.file || null;
  const removed = Boolean(state?.removed);
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => objectUrl && URL.revokeObjectURL(objectUrl), [objectUrl]);
  return objectUrl || (!removed && existingUrl) || "";
}

// Live preview of the entry pass on the chosen background (shown beside the upload boxes).
// Same fallback as the real pass: mobile empty -> desktop image -> website default.
function PassPreview({ desktopState, mobileState, existing }) {
  const [mode, setMode] = useState("mobile");
  const desktop = useShownImage(desktopState, existing.passBgDesktop || "");
  const mobile = useShownImage(mobileState, existing.passBgMobile || "");

  const bg =
    mode === "mobile"
      ? mobile || desktop || defaultBgMobile
      : desktop || defaultBgDesktop;
  const isDefault = mode === "mobile" ? !mobile && !desktop : !desktop;

  return (
    <div className="runImages__preview">
      <div className="runImages__previewHead">
        <span className="runImages__previewTitle">Preview</span>
        <div className="runImages__previewTabs" role="tablist">
          {["mobile", "desktop"].map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={`runImages__previewTab ${mode === m ? "is-active" : ""}`}
              onClick={() => setMode(m)}
            >
              {m === "mobile" ? "Mobile" : "Desktop"}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`runImages__screen runImages__screen--${mode}`}
        style={{ backgroundImage: `url("${bg}")` }}
      >
        <div className="runImages__miniPass">
          <div className="runImages__miniTop">
            <span className="runImages__miniBadge">
              <FaTicketAlt aria-hidden="true" /> Official Entry Pass
            </span>
            <img src={runLogo} alt="" className="runImages__miniLogo" />
            <span className="runImages__miniDate">29TH NOVEMBER 2026</span>
          </div>
          <div className="runImages__miniBottom">
            <i className="runImages__miniLine" />
            <i className="runImages__miniLine runImages__miniLine--short" />
            <i className="runImages__miniQr" />
            <span className="runImages__miniValid">Valid Entry Pass</span>
          </div>
        </div>
      </div>
      <small className="runImages__previewNote">
        {isDefault ? "Default background" : "Your uploaded background"}
      </small>
    </div>
  );
}

export default function RunImagesSection({ value = {}, existing = {}, onChange }) {
  return (
    <div className="createEvent__fieldGroup runImages">
      <label className="createEvent__label">Let's Run images</label>
      <p className="runImages__note">
        Optional. Leave empty to use the default background. If only Desktop is added, the same image is used on mobile.
        Max {MAX_MB} MB each (JPG, PNG or WEBP).
      </p>

      {GROUPS.map((group) => (
        <div className="runImages__group" key={group.title}>
          <div className="runImages__groupHead">
            <strong>{group.title}</strong>
            <span>{group.hint}</span>
          </div>
          <div className={group.preview ? "runImages__groupBody" : undefined}>
            <div className="runImages__items">
              {group.fields.map((field) => (
                <ImageBox
                  key={field.key}
                  field={field}
                  state={value[field.key]}
                  existingUrl={existing[field.key] || ""}
                  onChange={onChange}
                />
              ))}
            </div>
            {group.preview === "pass" && (
              <PassPreview
                desktopState={value.passBgDesktop}
                mobileState={value.passBgMobile}
                existing={existing}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}