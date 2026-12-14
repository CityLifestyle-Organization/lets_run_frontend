import "./App.css";
import "./assets/CSS/PageShell.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { useDispatch } from "react-redux";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { getProfile } from "./redux/auth/authSlice";
import { updateSiteMeta } from "./utilits/updateSiteMeta";
import useIdleLogout from "./hooks/useIdleLogout";
import useFloatingActionMenus from "./hooks/useFloatingActionMenus";
import ProtectedRoute from "./routes/ProtectedRoute";
import TopProgressLoader from "./Components/TopProgressLoader";

const Login = lazy(() => import("./Pages/Login"));
const DashboardPage = lazy(() => import("./Pages/DashboardPage"));
const User = lazy(() => import("./Pages/User"));
const Role = lazy(() => import("./Pages/Role"));
const Admin = lazy(() => import("./Pages/Admin"));
const Profile = lazy(() => import("./Pages/Profile"));
const Event = lazy(() => import("./Pages/Event"));
const CreateEvent = lazy(() => import("./Pages/CreateEvent"));
const ViewEvent = lazy(() => import("./Pages/ViewEvent"));
const RunReportPage = lazy(() => import("./Pages/RunReportPage"));
const RunRegistration = lazy(() => import("./Pages/RunRegistration"));
const ContactBook = lazy(() => import("./Pages/ContactBook"));
// public pages (no login)
const Home = lazy(() => import("./Pages/Home"));
const PublicLetsRun = lazy(() => import("./Pages/PublicLetsRun"));
const PublicRunRegister = lazy(() => import("./Pages/PublicRunRegister"));
const Ticket = lazy(() => import("./Pages/Ticket"));
const PublicRsvp = lazy(() => import("./Pages/PublicRsvp"));
// scan-only account (gate staff / Android app)
const ScanPage = lazy(() => import("./Pages/ScanPage"));

function SiteMetaHandler() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Home ("/") gets the City Lifestyle favicon/title, other pages stay Let's Run.
    updateSiteMeta(pathname);
  }, [pathname]);
  return null;
}

function IdleLogoutHandler() {
  useIdleLogout();
  return null;
}

function FloatingActionMenusHandler() {
  useFloatingActionMenus();
  return null;
}

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    // The public form (/lets-run) needs no admin profile.
    const path = window.location.pathname;
    const isPublic =
      path === "/" || path === "/lets-run" || path === "/ticket" || path.startsWith("/run/") || path.startsWith("/rsvp/");
    if (localStorage.getItem("token") && !isPublic) {
      dispatch(getProfile());
    }
  }, [dispatch]);

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover draggable theme="light" />

      <BrowserRouter>
        <SiteMetaHandler />
        <IdleLogoutHandler />
        <FloatingActionMenusHandler />
        <TopProgressLoader />

        <Suspense fallback={null}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/lets-run" element={<PublicLetsRun />} />
            <Route path="/run/:token" element={<PublicRunRegister />} />
            <Route path="/ticket" element={<Ticket />} />
            <Route path="/rsvp/:answer/:token" element={<PublicRsvp />} />

            {/* Scan-only account (and admins): just the QR scanner */}
            <Route element={<ProtectedRoute scanOnly />}>
              <Route path="/scan" element={<ScanPage />} />
            </Route>

            {/* Admin (login needed) */}
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/user" element={<User />} />
              <Route path="/role" element={<Role />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/event" element={<Event />} />
              <Route path="/create-event" element={<CreateEvent />} />
              <Route path="/view-event/:id" element={<ViewEvent />} />
              <Route path="/run-report" element={<RunReportPage />} />
              <Route path="/run-registration" element={<RunRegistration />} />
              <Route path="/contact-book" element={<ContactBook />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
}

export default App;