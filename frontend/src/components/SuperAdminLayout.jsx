import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/super-admin/dashboard", label: "Dashboard" },
  { to: "/super-admin/users", label: "Users" },
  { to: "/super-admin/complaints", label: "Complaints" },
  { to: "/super-admin/account", label: "My Account" },
];

function SuperAdminLayout({ user, onLogout }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  return (
    <div className="sa-shell">
      {drawerOpen && (
        <div
          className="sa-backdrop"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sa-sidebar ${drawerOpen ? "sa-sidebar-open" : ""}`}
        aria-label="Super Admin navigation"
      >
        <div className="sa-sidebar-header">
          <div className="brand">
            <div className="brand-mark">C</div>
            <div>
              <h1>CampusCare</h1>
              <span>Super Admin Panel</span>
            </div>
          </div>
          <button
            type="button"
            className="sa-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        <nav className="sa-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sa-nav-link ${isActive ? "sa-nav-link-active" : ""}`
              }
              onClick={() => setDrawerOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sa-sidebar-footer">
          <button
            type="button"
            className="sa-sidebar-logout"
            onClick={() => {
              setDrawerOpen(false);
              onLogout();
            }}
          >
            Logout
          </button>
        </div>
      </aside>

      <div className="sa-main">
        <header className="sa-topbar">
          <div className="sa-topbar-left">
            <button
              type="button"
              className="sa-menu-toggle"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
            >
              ☰
            </button>
            <div className="sa-topbar-title">Super Admin Console</div>
          </div>

          <div className="sa-topbar-user">
            <div className="sa-user-meta">
              <strong>{user.fullName}</strong>
              <span>{user.loginId}</span>
            </div>
            <span className="role-pill">{user.role}</span>
          </div>
        </header>

        <main className="sa-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SuperAdminLayout;
