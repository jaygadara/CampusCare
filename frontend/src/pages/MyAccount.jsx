import { useEffect, useState } from "react";

function MyAccount({ api, user, onUnauthorized, onLogoutAllSuccess }) {
  const [profile, setProfile] = useState(user);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem("campuscare_token");

    const loadProfile = async () => {
      try {
        const response = await api.get("/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active && response.data?.user) {
          setProfile(response.data.user);
        }
      } catch (err) {
        if (active && err.response?.status === 401) {
          onUnauthorized();
        }
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [api, onUnauthorized]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setConfirmOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);

    const token = sessionStorage.getItem("campuscare_token");

    try {
      const response = await api.post(
        "/auth/change-password",
        {
          currentPassword,
          newPassword,
          confirmNewPassword,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      const revoked = response.data?.otherSessionsRevoked;
      setMessage(
        revoked
          ? `${response.data.message} (${revoked} other session(s) signed out.)`
          : response.data.message
      );
    } catch (err) {
      if (err.response?.status === 401) {
        const msg = err.response?.data?.message || "";
        if (!msg.toLowerCase().includes("current password")) {
          onUnauthorized();
          return;
        }
      }
      setError(
        err.response?.data?.message || "Unable to change password. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    setError("");
    const token = sessionStorage.getItem("campuscare_token");

    try {
      const response = await api.post(
        "/auth/logout-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setConfirmOpen(false);
      onLogoutAllSuccess(
        response.data?.message || "Logged out from all devices successfully."
      );
    } catch (err) {
      setConfirmOpen(false);
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      setError(
        err.response?.data?.message || "Unable to logout from all devices."
      );
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="sa-page">
      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ACCOUNT OVERVIEW</span>
            <h3>My Profile</h3>
          </div>
          <span className="role-pill">{profile?.role || user.role}</span>
        </div>

        <div className="profile-grid">
          <div>
            <span>Full Name</span>
            <strong>{profile?.fullName || user.fullName}</strong>
          </div>
          <div>
            <span>Login ID</span>
            <strong>{profile?.loginId || user.loginId}</strong>
          </div>
          <div>
            <span>Email Address</span>
            <strong>{profile?.email || "—"}</strong>
          </div>
          <div>
            <span>Account Role</span>
            <strong>{profile?.role || user.role}</strong>
          </div>
        </div>
      </section>

      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SECURITY</span>
            <h3>Change Password</h3>
          </div>
        </div>

        <form className="sa-account-form" onSubmit={handleChangePassword}>
          <div className="form-field">
            <label htmlFor="currentPassword">Current Password</label>
            <input
              id="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
              required
            />
          </div>

          <div className="complaint-form-grid">
            <div className="form-field">
              <label htmlFor="accountNewPassword">New Password</label>
              <input
                id="accountNewPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="accountConfirmPassword">Confirm New Password</label>
              <input
                id="accountConfirmPassword"
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <p className="password-hint">
            Must be at least 8 characters with uppercase, lowercase, number, and
            special character. Changing your password signs out other active
            devices.
          </p>

          <button
            type="submit"
            className="primary-button complaint-submit-btn"
            disabled={submitting}
          >
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>

        {message && (
          <div className="alert success-alert" role="status">
            {message}
          </div>
        )}
        {error && (
          <div className="alert error-alert" role="alert">
            {error}
          </div>
        )}
      </section>

      <section className="dashboard-card sa-danger-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ACTIVE SESSIONS</span>
            <h3>Logout from All Devices</h3>
          </div>
        </div>
        <p className="sa-danger-text">
          End every active session for your Super Admin account, including this
          browser. You will need to sign in again with your password and email
          OTP.
        </p>
        <button
          type="button"
          className="danger-button"
          onClick={() => setConfirmOpen(true)}
        >
          Logout from All Devices
        </button>
      </section>

      {confirmOpen && (
        <div
          className="modal-overlay"
          onClick={() => !loggingOutAll && setConfirmOpen(false)}
        >
          <div
            className="modal-card modal-card-sm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logoutAllTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="logoutAllTitle">Logout from all devices?</h3>
            <p className="modal-description">
              This will immediately revoke all active sessions for your account,
              including your current session.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="refresh-button"
                onClick={() => setConfirmOpen(false)}
                disabled={loggingOutAll}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={handleLogoutAll}
                disabled={loggingOutAll}
              >
                {loggingOutAll ? "Signing out..." : "Yes, logout all"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyAccount;
