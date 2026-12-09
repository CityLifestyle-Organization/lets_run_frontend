import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { HiOutlineLogout } from "react-icons/hi";
import Swal from "sweetalert2";

import QRScannerModal from "../Components/QRScanner/QRScannerModal";
import { clearAuth } from "../redux/auth/authSlice";
import logo from "../assets/images/logo/city-lifestyle-logo.jpg";
import "../assets/CSS/ScanPage.css";

// The ONLY screen of a scan-only account (gate staff / the Android app).
// No sidebar, no dashboard, no reports - just the QR scanner and Logout.
export default function ScanPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const name = profile?.name || authUser?.name || "";

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Logout?",
      text: "Do you want to logout from the scanner?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Logout",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;
    dispatch(clearAuth());
    navigate("/login", { replace: true });
  };

  return (
    <div className="scanPage">
      <header className="scanPage__bar">
        <div className="scanPage__brand">
          <img src={logo} alt="City Lifestyle" className="scanPage__logo" />
          <div>
            <strong>Let&apos;s Run</strong>
            <span>{name ? `Gate scanner · ${name}` : "Gate scanner"}</span>
          </div>
        </div>
        <button type="button" className="scanPage__logout" onClick={handleLogout} aria-label="Logout" title="Logout">
          <HiOutlineLogout />
        </button>
      </header>

      {/* The scanner stays open on this page: closing it just starts a fresh scan. */}
      <QRScannerModal isOpen onClose={() => {}} />
    </div>
  );
}
