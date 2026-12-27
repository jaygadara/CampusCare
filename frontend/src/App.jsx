import { useCallback, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import axios from "axios";
import ComplaintsSection from "./components/ComplaintsSection";
import ProtectedRoute from "./components/ProtectedRoute";
import SuperAdminLayout from "./components/SuperAdminLayout";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import UserManagement from "./pages/UserManagement";
import MyAccount from "./pages/MyAccount";
import "./App.css";

const API = axios.create({ baseURL: "/api" });
const ROLES = ["Student", "Faculty", "Peon", "Admin", "Super Admin"];

function AuthShell({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-decoration decoration-one" />
      <div className="auth-decoration decoration-two" />

      <main className="auth-layout">
        <section className="intro-panel">
          <div className="brand">
            <div className="brand-mark">C</div>
            <div>
              <h1>CampusCare</h1>
              <span>College Complaint Management System</span>
            </div>
          </div>

          <div className="intro-content">
            <span className="eyebrow">A BETTER CAMPUS STARTS HERE</span>
            <h2>
              Your campus.
              <br />
              Your voice.
              <br />
              <span>Our responsibility.</span>
            </h2>
            <p>
              A simple and secure platform to connect your campus community and
              make every concern count.
            </p>
            <div className="intro-feature">
              <span className="feature-icon">✓</span>
              <span>Secure access for authorised campus members</span>
            </div>
            <div className="intro-feature">
              <span className="feature-icon">✓</span>
              <span>Email OTP authentication</span>
            </div>
          </div>

          <div className="intro-footer">
            CAMPUSCARE · CONNECTING OUR COMMUNITY
          </div>
        </section>

        <section className="form-panel">
          <div className="mobile-brand">
            <div className="brand-mark">C</div>
            <h1>CampusCare</h1>
          </div>

          <div className="auth-form-wrap">{children}</div>

          <footer className="form-footer">
            © {new Date().getFullYear()} CampusCare. All rights reserved.
          </footer>
        </section>
      </main>
    </div>
  );
}

function Alerts({ message, error }) {
  return (
    <>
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
    </>
  );
}

function App() {
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState("");
  const [role, setRole] = useState("Student");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [user, setUser] = useState(() => {
    try {
      const token = sessionStorage.getItem("campuscare_token");
      const saved = JSON.parse(sessionStorage.getItem("campuscare_user"));
      return token && saved ? saved : null;
    } catch {
      return null;
    }
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setMessage("");
    setError("");
  };

  const showError = (err) => {
    setError(
      err.response?.data?.message || "Something went wrong. Please try again."
    );
  };

  const homePathForUser = (u) =>
    u?.role === "Super Admin" ? "/super-admin/dashboard" : "/dashboard";

  const goToAuthPath = (path) => {
    resetMessages();
    setOtp("");
    setNewPassword("");
    setConfirmNewPassword("");
    navigate(path);
  };

  const clearSessionAndRedirect = useCallback(
    (errNotice = "", successNotice = "") => {
      sessionStorage.removeItem("campuscare_token");
      sessionStorage.removeItem("campuscare_user");

      setUser(null);
      setLoginId("");
      setRole("Student");
      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setError(errNotice);
      setMessage(successNotice);
      navigate("/login", { replace: true });
    },
    [navigate]
  );

  const handleUnauthorized = useCallback(() => {
    clearSessionAndRedirect("Your session expired or was revoked. Please login again.");
  }, [clearSessionAndRedirect]);

  const requestLoginOTP = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const response = await API.post("/auth/request-otp", {
        loginId: loginId.trim(),
        password,
        role,
      });

      setMessage(response.data.message);
      navigate("/login-otp");
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const verifyLoginOTP = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const response = await API.post("/auth/verify-otp", {
        loginId: loginId.trim(),
        otp,
        role,
      });

      sessionStorage.setItem("campuscare_token", response.data.token);
      sessionStorage.setItem(
        "campuscare_user",
        JSON.stringify(response.data.user)
      );

      setUser(response.data.user);
      setPassword("");
      setOtp("");
      resetMessages();
      navigate(homePathForUser(response.data.user), { replace: true });
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const requestPasswordOTP = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const response = await API.post("/auth/forgot-password", {
        loginId: loginId.trim(),
      });

      setMessage(response.data.message);
      navigate("/reset-otp");
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const verifyResetOTP = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const response = await API.post("/auth/verify-reset-otp", {
        loginId: loginId.trim(),
        otp,
      });

      setMessage(response.data.message);
      navigate("/new-password");
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const response = await API.post("/auth/reset-password", {
        loginId: loginId.trim(),
        otp,
        newPassword,
        confirmNewPassword,
      });

      setMessage(response.data.message);
      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      navigate("/login");
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    const token = sessionStorage.getItem("campuscare_token");

    try {
      await API.post(
        "/auth/logout",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {
      // Clear local session even if the server request fails.
    }

    clearSessionAndRedirect("", "");
  };

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={homePathForUser(user)} replace />
          ) : (
            <AuthShell>
              <span className="eyebrow">WELCOME BACK</span>
              <h2>Sign in to your account</h2>
              <p className="form-description">
                Select your role and enter your account details.
              </p>

              <form onSubmit={requestLoginOTP}>
                <label htmlFor="role">Select Role</label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                >
                  {ROLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <label htmlFor="loginId">Login ID</label>
                <input
                  id="loginId"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="Enter your Login ID"
                  autoComplete="username"
                  required
                />

                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <div className="form-links form-links-end">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => goToAuthPath("/forgot-password")}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Please wait..." : "Login"}
                  {!loading && <span>→</span>}
                </button>
              </form>

              <Alerts message={message} error={error} />
            </AuthShell>
          )
        }
      />

      <Route
        path="/login-otp"
        element={
          user ? (
            <Navigate to={homePathForUser(user)} replace />
          ) : (
            <AuthShell>
              <span className="eyebrow">TWO-STEP VERIFICATION</span>
              <h2>Check your email</h2>
              <p className="form-description">
                Enter the 6-digit login OTP sent to your registered email
                address.
              </p>
              <form onSubmit={verifyLoginOTP}>
                <label htmlFor="loginOtp">Verification code</label>
                <input
                  id="loginOtp"
                  className="otp-input"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  inputMode="numeric"
                  maxLength={6}
                  required
                />
                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? "Verifying..." : "Verify and sign in"}
                  {!loading && <span>→</span>}
                </button>
              </form>
              <button
                type="button"
                className="back-button"
                onClick={() => goToAuthPath("/login")}
              >
                ← Back to login
              </button>
              <Alerts message={message} error={error} />
            </AuthShell>
          )
        }
      />

      <Route
        path="/forgot-password"
        element={
          user ? (
            <Navigate to={homePathForUser(user)} replace />
          ) : (
            <AuthShell>
              <span className="eyebrow">ACCOUNT RECOVERY</span>
              <h2>Forgot password?</h2>
              <p className="form-description">
                Enter your Login ID. We&apos;ll send a reset OTP to your
                registered email.
              </p>
              <form onSubmit={requestPasswordOTP}>
                <label htmlFor="forgotLoginId">Login ID</label>
                <input
                  id="forgotLoginId"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="Enter your Login ID"
                  required
                />
                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send reset OTP"}
                  {!loading && <span>→</span>}
                </button>
              </form>
              <button
                type="button"
                className="back-button"
                onClick={() => goToAuthPath("/login")}
              >
                ← Back to login
              </button>
              <Alerts message={message} error={error} />
            </AuthShell>
          )
        }
      />

      <Route
        path="/reset-otp"
        element={
          user ? (
            <Navigate to={homePathForUser(user)} replace />
          ) : (
            <AuthShell>
              <span className="eyebrow">ACCOUNT RECOVERY</span>
              <h2>Verify reset OTP</h2>
              <p className="form-description">
                Enter the 6-digit password reset OTP sent to your registered
                email.
              </p>
              <form onSubmit={verifyResetOTP}>
                <label htmlFor="resetOtp">Verification code</label>
                <input
                  id="resetOtp"
                  className="otp-input"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  inputMode="numeric"
                  maxLength={6}
                  required
                />
                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                  {!loading && <span>→</span>}
                </button>
              </form>
              <button
                type="button"
                className="back-button"
                onClick={() => goToAuthPath("/login")}
              >
                ← Back to login
              </button>
              <Alerts message={message} error={error} />
            </AuthShell>
          )
        }
      />

      <Route
        path="/new-password"
        element={
          user ? (
            <Navigate to={homePathForUser(user)} replace />
          ) : (
            <AuthShell>
              <span className="eyebrow">CREATE A NEW PASSWORD</span>
              <h2>Set new password</h2>
              <p className="form-description">
                Your OTP is verified. Enter your new password below.
              </p>
              <form onSubmit={resetPassword}>
                <label htmlFor="newPassword">New password</label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="confirmNewPassword">Confirm new password</label>
                <input
                  id="confirmNewPassword"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  required
                />

                <p className="password-hint">
                  At least 8 characters with uppercase, lowercase, number and
                  special character.
                </p>

                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Resetting..." : "Reset password"}
                  {!loading && <span>→</span>}
                </button>
              </form>
              <button
                type="button"
                className="back-button"
                onClick={() => goToAuthPath("/login")}
              >
                ← Back to login
              </button>
              <Alerts message={message} error={error} />
            </AuthShell>
          )
        }
      />

      {/* Standard Dashboard for Student, Faculty, Peon, Admin */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute
            user={user}
            allowedRoles={["Student", "Faculty", "Peon", "Admin"]}
          >
            <div className="dashboard-page">
              <header className="topbar">
                <div className="brand">
                  <div className="brand-mark">C</div>
                  <div>
                    <h1>CampusCare</h1>
                    <span>College Complaint Management System</span>
                  </div>
                </div>
                <button className="logout-button" onClick={logout}>
                  Logout
                </button>
              </header>

              <main className="dashboard-content">
                <div className="welcome-card">
                  <span className="eyebrow">YOUR CAMPUS, YOUR VOICE</span>
                  <h2>Welcome, {user?.fullName}</h2>
                  <p>You are successfully logged in to CampusCare.</p>
                </div>

                <section className="profile-card">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">ACCOUNT OVERVIEW</span>
                      <h3>Your Profile</h3>
                    </div>
                    <span className="role-pill">{user?.role}</span>
                  </div>

                  <div className="profile-grid">
                    <div>
                      <span>Full Name</span>
                      <strong>{user?.fullName}</strong>
                    </div>
                    <div>
                      <span>Login ID</span>
                      <strong>{user?.loginId}</strong>
                    </div>
                    <div>
                      <span>Account Role</span>
                      <strong>{user?.role}</strong>
                    </div>
                  </div>
                </section>

                {user && (
                  <ComplaintsSection
                    api={API}
                    user={user}
                    onUnauthorized={handleUnauthorized}
                  />
                )}
              </main>
            </div>
          </ProtectedRoute>
        }
      />

      {/* Protected Super Admin Module */}
      <Route
        path="/super-admin"
        element={
          <ProtectedRoute user={user} allowedRoles={["Super Admin"]}>
            <SuperAdminLayout user={user} onLogout={logout} />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <SuperAdminDashboard
              api={API}
              user={user}
              onUnauthorized={handleUnauthorized}
            />
          }
        />
        <Route
          path="users"
          element={
            <UserManagement api={API} onUnauthorized={handleUnauthorized} />
          }
        />
        <Route
          path="complaints"
          element={
            <div className="sa-page sa-complaints-wrap">
              {user && (
                <ComplaintsSection
                  api={API}
                  user={user}
                  onUnauthorized={handleUnauthorized}
                />
              )}
            </div>
          }
        />
        <Route
          path="account"
          element={
            <MyAccount
              api={API}
              user={user}
              onUnauthorized={handleUnauthorized}
              onLogoutAllSuccess={(msg) => clearSessionAndRedirect("", msg)}
            />
          }
        />
      </Route>

      {/* Fallback */}
      <Route
        path="*"
        element={
          <Navigate to={user ? homePathForUser(user) : "/login"} replace />
        }
      />
    </Routes>
  );
}

export default App;
