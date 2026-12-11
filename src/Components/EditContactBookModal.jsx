import { useEffect, useState } from "react";
import { FaTimes } from "react-icons/fa";

import { updateContactBookApi } from "../services/contactBookService";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";

import "../assets/CSS/CreateCompanyCategoryModal.css";

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Edit name / email of one Contact Book row. The mobile number is the key of
// the row, so it can only be read here.
export default function EditContactBookModal({ item, onClose, onSaved }) {
  const [name, setName] = useState(item.name || "");
  const [email, setEmail] = useState(item.email || "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const validate = () => {
    const next = {};
    if (!name.replace(/\s+/g, " ").trim()) next.name = "Name is required.";
    const mail = email.trim();
    if (mail && !EMAIL_RX.test(mail)) next.email = "Enter a valid email address.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await updateContactBookApi(item._id, { name: name.replace(/\s+/g, " ").trim(), email: email.trim() });
      showSuccess("Contact updated.");
      onSaved();
      onClose();
    } catch (err) {
      showError(getErrorText(err, "Unable to update this contact."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="companyCategoryModalOverlay" onClick={onClose}>
      <form className="createCompanyCategoryModal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate>
        <div className="modalHeader">
          <h2 className="modalTitle">Edit Contact</h2>
          <button type="button" className="closeIconButton" onClick={onClose} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        <div className="formGrid">
          <div className="fieldGroup fieldGroupFull">
            <label className="fieldLabel" htmlFor="cbName">
              Name <span className="required">*</span>
            </label>
            <input id="cbName" type="text" className="fieldInput" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            {errors.name && <p className="fieldError">{errors.name}</p>}
          </div>

          <div className="fieldGroup fieldGroupFull">
            <label className="fieldLabel" htmlFor="cbMobile">Mobile Number</label>
            <input id="cbMobile" type="text" className="fieldInput" value={item.mobile} disabled readOnly />
          </div>

          <div className="fieldGroup fieldGroupFull">
            <label className="fieldLabel" htmlFor="cbEmail">Email</label>
            <input id="cbEmail" type="email" className="fieldInput" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
            {errors.email && <p className="fieldError">{errors.email}</p>}
          </div>
        </div>

        <div className="modalFooter">
          <button type="button" className="modalCloseButton" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="modalCreateButton" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
