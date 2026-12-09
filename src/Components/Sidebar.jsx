import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import { MdDashboard, MdClose, MdKeyboardArrowDown } from "react-icons/md";
import { FaUsers, FaRunning } from "react-icons/fa";
import { BsCalendarEventFill } from "react-icons/bs";

import "../assets/CSS/Sidebar.css";
import logo from "../assets/images/logo/city-lifestyle-logo.jpg";

// Let's Run admin: only these four items.
const menuItems = [
  { label: "Dashboard", icon: <MdDashboard />, path: "/dashboard" },
  {
    label: "User Management",
    icon: <FaUsers />,
    submenu: [
      { label: "Users", path: "/user" },
      { label: "Roles", path: "/role" },
      { label: "Admins", path: "/admin" },
    ],
  },
  { label: "Event", icon: <BsCalendarEventFill />, path: "/event" },
  { label: "Run Report", icon: <FaRunning />, path: "/run-report" },
];

export default function Sidebar() {
  const location = useLocation();

  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const role = profile?.role ?? authUser?.role;

  // Everything in the Let's Run admin is for admin accounts only.
  const visibleMenuItems = role === "admin" ? menuItems : [];

  const [isOpen, setIsOpen] = useState(false);
  const activeSubmenuLabel =
    visibleMenuItems.find((item) => item.submenu?.some((sub) => location.pathname === sub.path))?.label || null;
  const [expandedMenu, setExpandedMenu] = useState(activeSubmenuLabel);

  useEffect(() => {
    if (activeSubmenuLabel) setExpandedMenu(activeSubmenuLabel);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeSidebar = () => setIsOpen(false);
  const toggleSubmenu = (label) => setExpandedMenu((prev) => (prev === label ? null : label));

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    window.addEventListener("toggle-sidebar", handleToggle);
    return () => window.removeEventListener("toggle-sidebar", handleToggle);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeSidebar();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <div className={`overlay ${isOpen ? "visible" : ""}`} onClick={closeSidebar} />

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebarHeader">
          <div className="logoWrap">
            <img src={logo} alt="City Lifestyle" className="logoIcon" />
            <div className="logoText">
              <span className="logoShubh">City</span>
              <span className="logoHindi">Lifestyle</span>
            </div>
          </div>

          <button type="button" className="closeButton" onClick={closeSidebar} aria-label="Close sidebar">
            <MdClose />
          </button>
        </div>

        <nav className="nav">
          {visibleMenuItems.map((item) => {
            if (item.submenu) {
              const isExpanded = expandedMenu === item.label;
              return (
                <div key={item.label}>
                  <button type="button" className="navItem" onClick={() => toggleSubmenu(item.label)}>
                    <span className="icon">{item.icon}</span>
                    <span className="label">{item.label}</span>
                    <span className={`chevron ${isExpanded ? "rotated" : ""}`}>
                      <MdKeyboardArrowDown />
                    </span>
                  </button>

                  <div className={`submenuWrapper ${isExpanded ? "expanded" : ""}`}>
                    <div className="submenuInner">
                      <div className="submenu">
                        {item.submenu.map((subItem) => (
                          <NavLink
                            key={subItem.label}
                            to={subItem.path}
                            className={({ isActive }) => `submenuItem ${isActive ? "active" : ""}`}
                            onClick={closeSidebar}
                          >
                            <span className="submenuDash">-</span>
                            <span>{subItem.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `navItem ${isActive ? "active" : ""}`}
                onClick={closeSidebar}
              >
                <span className="icon">{item.icon}</span>
                <span className="label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
