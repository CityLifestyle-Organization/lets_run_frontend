import { useEffect, useRef, useState } from "react";
import { FaTimes } from "react-icons/fa";

import { createContactBookApi, updateContactBookApi } from "../services/contactBookService";
import { getErrorText } from "../utilits/apiError";
import { showError, showSuccess } from "../utilits/toast";
import { getInstagramUrl, instagramLinkError } from "../utilits/instagram";
import { newReferencesFrom } from "../utilits/references";
import ContactPhotoPicker from "./ContactPhotoPicker";
// Same look as Create Contact of Parv.
import "../assets/CSS/CreateContactModal.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUS_OPTIONS = ["Active", "Inactive"];
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const MAX_IMAGE_BYTES = 100 * 1024 * 1024;

const normalizeStatus = (value) => (String(value || "").trim().toLowerCase() === "inactive" ? "Inactive" : "Active");
const localMobile = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
};

/**
 * Add a contact (Contact Book -> Add Contact) or, when `contact` is passed,
 * edit one (Action -> Edit). Same fields and order as the Contact Book of
 * Parv. Required: Full Name + WhatsApp Number.
 */
export default function ContactBookModal({ contact = null, connected = {}, onClose, onSaved }) {
  const isEdit = Boolean(contact?._id);
  contact = contact || {};

  const [form, setForm] = useState({
    name: contact.name || "",
    mobile: contact.mobile || "",
    email: contact.email || "",
    profession: contact.profession || "",
    companyName: contact.companyName || "",
    area: contact.area || "",
    city: contact.city || "",
    state: contact.state || "",
    sourceNote: contact.sourceNote || "",
    // Add only: where the new contact is saved. "cl" / "cafe" is ALSO saved in that app.
    tag: "lr",
    remark: contact.remark || "",
    memberStatus: normalizeStatus(contact.memberStatus),
    designation: contact.designation || "",
    address: contact.address || "",
    instagramId: getInstagramUrl(contact.instagramId),
    relationship: contact.relationship === "Couple" ? "Couple" : "Single",
    spouseName: contact.spouseName || "",
    spouseMobile: contact.spouseMobile || "",
    spouseInstagramId: getInstagramUrl(contact.spouseInstagramId),
    spouseProfession: contact.spouseProfession || "",
  });

  // `file` = newly picked (not uploaded yet), `preview` = what the circle
  // shows, `remove` = Remove pressed on a SAVED photo.
  const [profilePhoto, setProfilePhoto] = useState({ file: null, preview: contact.profileImage || "", remove: false });
  const [spousePhoto, setSpousePhoto] = useState({ file: null, preview: contact.spouseProfileImage || "", remove: false });
  const profilePhotoRef = useRef(profilePhoto);
  const spousePhotoRef = useRef(spousePhoto);
  profilePhotoRef.current = profilePhoto;
  spousePhotoRef.current = spousePhoto;

  const releasePreview = (photo) => {
    if (photo?.file && photo.preview) URL.revokeObjectURL(photo.preview);
  };

  useEffect(() => {
    return () => {
      releasePreview(profilePhotoRef.current);
      releasePreview(spousePhotoRef.current);
    };
  }, []);

  const [references, setReferences] = useState(contact.references || []);
  const [referenceInput, setReferenceInput] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // The page behind the popup does not scroll.
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const pickPhoto = (kind, file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showError("Only PNG, JPG, JPEG and WEBP files are allowed.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showError("Image size should be less than 100MB.");
      return;
    }
    const setter = kind === "spouse" ? setSpousePhoto : setProfilePhoto;
    const current = kind === "spouse" ? spousePhotoRef.current : profilePhotoRef.current;
    releasePreview(current);
    setter({ file, preview: URL.createObjectURL(file), remove: false });
  };

  const removePhoto = (kind) => {
    const setter = kind === "spouse" ? setSpousePhoto : setProfilePhoto;
    const current = kind === "spouse" ? spousePhotoRef.current : profilePhotoRef.current;
    const saved = kind === "spouse" ? contact.spouseProfileImage : contact.profileImage;
    releasePreview(current);
    setter({ file: null, preview: "", remove: Boolean(isEdit && saved) });
  };

  const setField = (key) => (e) => {
    const value = key === "mobile" || key === "spouseMobile" ? e.target.value.replace(/[^\d+\s]/g, "") : e.target.value;
    setForm((prev) => ({
      ...prev,
      [key]: value,
      // Single = no spouse details.
      ...(key === "relationship" && value !== "Couple"
        ? { spouseName: "", spouseMobile: "", spouseInstagramId: "", spouseProfession: "" }
        : {}),
    }));
    if (key === "relationship" && value !== "Couple") {
      releasePreview(spousePhotoRef.current);
      setSpousePhoto({ file: null, preview: "", remove: Boolean(isEdit && contact.spouseProfileImage) });
    }
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  // ---- References (chips) ----
  const addReference = () => {
    const textValue = referenceInput.trim();
    if (!textValue) return;
    // "Ramesh & Suresh" / "Ramesh/Suresh" / "Ramesh-Suresh" = two references.
    const fresh = newReferencesFrom(textValue, references);
    if (fresh.length === 0) {
      setErrors((prev) => ({ ...prev, references: "This reference has already been added." }));
      return;
    }
    setReferences((prev) => [...prev, ...fresh]);
    setReferenceInput("");
    setErrors((prev) => ({ ...prev, references: "" }));
  };

  const onReferenceKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addReference();
    }
  };

  const removeReference = (index) => setReferences((prev) => prev.filter((_, i) => i !== index));

  // A reference typed but not yet "Add"-ed is not lost on save.
  const finalReferences = () => {
    const fresh = newReferencesFrom(referenceInput, references);
    return fresh.length === 0 ? references : [...references, ...fresh];
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Full Name is required.";

    if (!form.mobile.trim()) next.mobile = "WhatsApp Number is required.";
    else if (!/^[6-9]\d{9}$/.test(localMobile(form.mobile))) next.mobile = "Enter a valid 10-digit mobile number.";

    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) next.email = "Enter a valid email.";

    const instagramError = instagramLinkError(form.instagramId);
    if (instagramError) next.instagramId = instagramError;

    if (form.relationship === "Couple") {
      if (form.spouseMobile.trim() && !/^[6-9]\d{9}$/.test(localMobile(form.spouseMobile))) {
        next.spouseMobile = "Enter a valid 10-digit mobile number.";
      }
      const spouseInstagramError = instagramLinkError(form.spouseInstagramId);
      if (spouseInstagramError) next.spouseInstagramId = spouseInstagramError;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (saving || !validate()) return;

    const isCouple = form.relationship === "Couple";
    const json = { ...form, references: finalReferences() };

    // Plain JSON when no photo was touched; multipart/form-data only when a
    // photo is picked or removed.
    const photoTouched = profilePhoto.file || profilePhoto.remove || spousePhoto.file || spousePhoto.remove;
    let payload = json;

    if (photoTouched) {
      payload = new FormData();
      Object.entries(json).forEach(([key, value]) =>
        payload.append(key, key === "references" ? JSON.stringify(value) : value)
      );
      if (profilePhoto.file) payload.append("profileImage", profilePhoto.file);
      else if (profilePhoto.remove) payload.append("removeProfileImage", "true");

      if (isCouple) {
        if (spousePhoto.file) payload.append("spouseProfileImage", spousePhoto.file);
        else if (spousePhoto.remove) payload.append("removeSpouseProfileImage", "true");
      } else if (spousePhoto.remove) {
        payload.append("removeSpouseProfileImage", "true");
      }
    }

    setSaving(true);
    try {
      const res = isEdit ? await updateContactBookApi(contact._id, payload) : await createContactBookApi(payload);
      showSuccess(res?.message || (isEdit ? "Contact updated successfully" : "Contact added successfully"));
      onSaved?.(res?.data);
      onClose();
    } catch (err) {
      const message = getErrorText(err, isEdit ? "Failed to update contact" : "Failed to add contact");
      // A mobile problem is shown under the Mobile field.
      if (typeof message === "string" && /mobile|whatsapp/i.test(message)) {
        setErrors((prev) => ({ ...prev, mobile: message }));
        return;
      }
      showError(message);
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, extra = {}) => (
    <div className={`contactFieldGroup ${extra.wide ? "contactFieldGroupFull" : ""}`}>
      <label className="contactFieldLabel" htmlFor={`cb-${key}`}>
        {label}
        {extra.required && <span className="contactRequired"> *</span>}
      </label>
      <input
        id={`cb-${key}`}
        type="text"
        className="contactFieldInput"
        placeholder={extra.placeholder || label}
        value={form[key]}
        onChange={setField(key)}
        inputMode={extra.inputMode}
        maxLength={extra.maxLength}
      />
      {errors[key] && <p className="contactFieldError">{errors[key]}</p>}
    </div>
  );

  return (
    <div className="contactModalOverlay" onClick={saving ? undefined : onClose}>
      <form className="createContactModal" onClick={(e) => e.stopPropagation()} onSubmit={handleSave} noValidate>
        <div className="contactModalHeader">
          <h2 className="contactModalTitle">{isEdit ? "Edit Contact" : "Add Contact"}</h2>
          <button type="button" className="contactCloseIconButton" onClick={onClose} disabled={saving} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        <div className="contactFormGrid">
          {field("name", "Full Name", { required: true })}
          {field("mobile", "WhatsApp Number", {
            required: true,
            inputMode: "tel",
            maxLength: 16,
            placeholder: "WhatsApp Number (91 optional)",
          })}
          {field("companyName", "Company Name")}
          {field("designation", "Designation")}
          {field("profession", "Company Category", { wide: true })}
          {field("address", "Address")}
          {field("area", "Area")}
          {field("instagramId", "Instagram Link", { placeholder: "https://instagram.com/username" })}

          <div className="contactFieldGroup">
            <label className="contactFieldLabel">Profile Photo</label>
            <ContactPhotoPicker
              label="Profile photo"
              preview={profilePhoto.preview}
              onPick={(file) => pickPhoto("profile", file)}
              onRemove={() => removePhoto("profile")}
              disabled={saving}
            />
          </div>

          <div className="contactFieldGroup contactFieldGroupFull">
            <label className="contactFieldLabel" htmlFor="cb-relationship">Relationship</label>
            <select id="cb-relationship" className="contactFieldSelect" value={form.relationship} onChange={setField("relationship")}>
              <option value="Single">Single</option>
              <option value="Couple">Couple</option>
            </select>
          </div>

          {form.relationship === "Couple" && (
            <>
              {field("spouseName", "Spouse Name")}
              {field("spouseMobile", "Spouse Mobile Number", {
                inputMode: "tel",
                maxLength: 16,
                placeholder: "Spouse Mobile Number (91 optional)",
              })}
              {field("spouseInstagramId", "Spouse Instagram Link", { placeholder: "https://instagram.com/username" })}

              <div className="contactFieldGroup">
                <label className="contactFieldLabel">Spouse Profile Photo</label>
                <ContactPhotoPicker
                  label="Spouse profile photo"
                  preview={spousePhoto.preview}
                  onPick={(file) => pickPhoto("spouse", file)}
                  onRemove={() => removePhoto("spouse")}
                  disabled={saving}
                />
              </div>

              {field("spouseProfession", "Spouse Category", { wide: true })}
            </>
          )}

          <div className="contactFieldGroup contactFieldGroupFull">
            <label className="contactFieldLabel">Reference</label>
            <div className="referenceInputRow">
              <input
                type="text"
                className="contactFieldInput"
                placeholder="Type a reference and press Add"
                value={referenceInput}
                onChange={(e) => setReferenceInput(e.target.value)}
                onKeyDown={onReferenceKeyDown}
              />
              <button type="button" className="referenceAddButton" onClick={addReference}>
                Add
              </button>
            </div>

            {references.length > 0 && (
              <div className="referenceChipList">
                {references.map((reference, index) => (
                  <span key={`${reference}-${index}`} className="referenceChip">
                    {reference}
                    <button type="button" className="referenceChipRemove" onClick={() => removeReference(index)} aria-label={`Remove reference ${reference}`}>
                      <FaTimes />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {errors.references && <p className="contactFieldError">{errors.references}</p>}
          </div>

          {field("email", "Email", { placeholder: "name@example.com" })}
          {field("city", "City")}
          {field("state", "State")}

          <div className="contactFieldGroup">
            <label className="contactFieldLabel" htmlFor="cb-memberStatus">Status</label>
            <select id="cb-memberStatus" className="contactFieldSelect" value={form.memberStatus} onChange={setField("memberStatus")}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {!isEdit && (
            <div className="contactFieldGroup">
              <label className="contactFieldLabel" htmlFor="cb-tag">Source</label>
              <select id="cb-tag" className="contactFieldSelect" value={form.tag} onChange={setField("tag")}>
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
            </div>
          )}
          {field("sourceNote", "Source Note")}
          {field("remark", "Remark", { wide: true })}
        </div>

        <div className="contactModalFooter">
          <button type="button" className="contactModalCloseButton" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="contactModalCreateButton" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Contact"}
          </button>
        </div>
      </form>
    </div>
  );
}
