import { useEffect, useRef, useState } from "react";
import { FaTimes, FaFileUpload } from "react-icons/fa";

import { importContactBookApi } from "../services/contactBookService";
import { getErrorText } from "../utilits/apiError";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/CreateContactModal.css";

const MAX_BYTES = 10 * 1024 * 1024;

// Import a .csv into the Contact Book.
//   Source = Let's Run       -> saved in the Let's Run Contact Book
//   Source = Parv  -> saved in the Parv Contact Book
//   Source = Achieve  -> saved in the Achieve Contact Book
// Same number already there -> no second row: names merged, empty fields filled.
export default function ImportContactBookModal({ connected = {}, onClose, onImported }) {
  const [tag, setTag] = useState("lr");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const pick = (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    if (!/\.csv$/i.test(chosen.name)) {
      setError("Only .csv files are allowed. In Excel use File -> Save As -> CSV (UTF-8).");
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setError("File size should be less than 10MB.");
      return;
    }
    setError("");
    setResult(null);
    setFile(chosen);
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!file) {
      setError("Please choose a file.");
      return;
    }
    setBusy(true);
    try {
      const res = await importContactBookApi(file, tag);
      setResult(res?.data || null);
      showSuccess(res?.message || "Import finished.");
      onImported?.();
    } catch (err) {
      showError(getErrorText(err, "Unable to import this file."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="contactModalOverlay" onClick={busy ? undefined : onClose}>
      <form className="createContactModal" onClick={(e) => e.stopPropagation()} onSubmit={handleImport} noValidate>
        <div className="contactModalHeader">
          <h2 className="contactModalTitle">Import Contacts</h2>
          <button type="button" className="contactCloseIconButton" onClick={onClose} disabled={busy} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        {!result && (
          <div className="contactFormGrid">
            <div className="contactFieldGroup contactFieldGroupFull">
              <label className="contactFieldLabel" htmlFor="imp-tag">Source</label>
              <select id="imp-tag" className="contactFieldSelect" value={tag} onChange={(e) => setTag(e.target.value)} disabled={busy}>
                <option value="lr">Let's Run</option>
                <option value="cl" disabled={!connected.cl}>
                  Parv{connected.cl ? "" : " (not connected)"}
                </option>
                <option value="creator" disabled={!connected.creator}>
                  City Lifestyle{connected.creator ? "" : " (not connected)"}
                </option>
                <option value="cafe" disabled={!connected.cafe}>
                  Achieve{connected.cafe ? "" : " (not connected)"}
                </option>
              </select>
              <p className="contactFieldHint">
                {tag === "cl"
                  ? "Saved in the Parv Contact Book (and shown here with the Parv tag)."
                  : tag === "creator"
                  ? "Saved in the City Lifestyle Contact Book (and shown here with the City Lifestyle tag)."
                  : tag === "cafe"
                  ? "Saved in the Achieve Contact Book (and shown here with the Achieve tag)."
                  : "Saved in the Let's Run Contact Book."}
              </p>
            </div>

            <div className="contactFieldGroup contactFieldGroupFull">
              <label className="contactFieldLabel">File (.csv)</label>
              <input ref={inputRef} type="file" accept=".csv" hidden onChange={pick} />
              <button type="button" className="referenceAddButton" onClick={() => inputRef.current?.click()} disabled={busy}>
                <FaFileUpload /> {file ? "Change file" : "Choose file"}
              </button>
              {file && <p className="contactFieldHint">{file.name}</p>}
              {error && <p className="contactFieldError">{error}</p>}
              <p className="contactFieldHint">
                Needed columns: Name and Contact (mobile number). Optional: Email, Company, Designation, Category, Address,
                Area, City, State, Instagram, Relationship, Spouse Name, Spouse Mobile, Reference, Source, Remark, Status.
                The same number is never added twice - names are merged.
              </p>
            </div>
          </div>
        )}

        {result && (
          <div className="contactFormGrid">
            <div className="contactFieldGroup contactFieldGroupFull">
              <p className="contactFieldLabel">Import finished ({result.tagLabel})</p>
              <p className="contactFieldHint">
                {result.total} rows: {result.added} added, {result.merged} merged into an existing number,{" "}
                {result.unchanged} unchanged, {result.skipped} skipped.
              </p>
              {result.problems?.length > 0 && (
                <ul className="contactFieldHint" style={{ maxHeight: 180, overflowY: "auto", paddingLeft: 18 }}>
                  {result.problems.map((p) => (
                    <li key={`${p.row}-${p.mobile}`}>
                      Row {p.row}
                      {p.name ? ` (${p.name})` : ""}: {p.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="contactModalFooter">
          <button type="button" className="contactModalCloseButton" onClick={onClose} disabled={busy}>
            {result ? "Close" : "Cancel"}
          </button>
          {!result && (
            <button type="submit" className="contactModalCreateButton" disabled={busy || !file}>
              {busy ? "Importing..." : "Import"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
