import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

// No token -> login.
// Two kinds of accounts:
//   admin    -> the full panel (dashboard, events, run report, users ...)
//   checker  -> SCAN-ONLY account (gate staff / Android app): only /scan
// `adminOnly`  : admin pages. A scan-only account is sent to /scan, anyone else to /login.
// `scanOnly`   : the /scan page. Admins may open it too (handy for testing); a scan-only
//                account needs the "QR Pass" permission.
// The role is read from the live profile first, then from the user saved at login
// (available straight after a refresh, before the profile request finishes).
const ProtectedRoute = ({ adminOnly = false, scanOnly = false }) => {
  const token = localStorage.getItem("token");
  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);

  if (!token) return <Navigate to="/login" replace />;

  const role = profile?.role ?? authUser?.role;

  if (adminOnly && role && role !== "admin") {
    return <Navigate to={role === "checker" ? "/scan" : "/login"} replace />;
  }

  if (scanOnly && role === "checker") {
    const permissions = Array.isArray(profile?.permissions)
      ? profile.permissions
      : Array.isArray(authUser?.permissions)
        ? authUser.permissions
        : [];
    if (!permissions.includes("QR Pass")) return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
