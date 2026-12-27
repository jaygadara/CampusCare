import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const ROLE_ORDER = ["Student", "Faculty", "Peon", "Admin", "Super Admin"];

function SuperAdminDashboard({ api, user, onUnauthorized }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    const token = sessionStorage.getItem("campuscare_token");
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/auth/users/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(response.data.stats);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.response?.data?.message || "Unable to load user statistics.");
    } finally {
      setLoading(false);
    }
  }, [api, onUnauthorized]);

  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem("campuscare_token");

    const load = async () => {
      try {
        const response = await api.get("/auth/users/stats", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active) {
          setStats(response.data.stats);
          setError("");
        }
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          onUnauthorized();
          return;
        }
        setError(
          err.response?.data?.message || "Unable to load user statistics."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [api, onUnauthorized]);

  return (
    <div className="sa-page">
      <div className="welcome-card">
        <span className="eyebrow">SUPER ADMIN OVERVIEW</span>
        <h2>Welcome, {user.fullName}</h2>
        <p>
          Monitor campus accounts, manage roles, and oversee complaint status
          from one place.
        </p>
      </div>

      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LIVE DATABASE METRICS</span>
            <h3>User Statistics</h3>
          </div>
          <button
            type="button"
            className="refresh-button"
            onClick={fetchStats}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="alert error-alert" role="alert" style={{ marginTop: 0, marginBottom: "18px" }}>
            {error}
          </div>
        )}

        {loading && !stats ? (
          <p className="empty-state">Loading statistics...</p>
        ) : stats ? (
          <>
            <div className="sa-stats-grid">
              <div className="sa-stat-card">
                <span>Total Users</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="sa-stat-card sa-stat-active">
                <span>Active Users</span>
                <strong>{stats.active}</strong>
              </div>
              <div className="sa-stat-card sa-stat-inactive">
                <span>Inactive Users</span>
                <strong>{stats.inactive}</strong>
              </div>
              <div className="sa-stat-card sa-stat-warning">
                <span>Unverified Emails</span>
                <strong>{stats.unverified}</strong>
              </div>
            </div>

            <div className="sa-role-breakdown">
              <h4>Users by Role</h4>
              <div className="sa-role-grid">
                {ROLE_ORDER.map((roleName) => (
                  <div key={roleName} className="sa-role-card">
                    <span>{roleName}</span>
                    <strong>{stats.byRole?.[roleName] ?? 0}</strong>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}

        <div className="sa-quick-links">
          <Link to="/super-admin/users" className="sa-quick-link">
            Manage Users →
          </Link>
          <Link to="/super-admin/complaints" className="sa-quick-link sa-quick-link-secondary">
            View All Complaints →
          </Link>
        </div>
      </section>
    </div>
  );
}

export default SuperAdminDashboard;
