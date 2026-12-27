import { useEffect, useRef, useState } from "react";

const ASSIGNABLE_ROLES = ["Student", "Faculty", "Peon", "Admin"];
const FILTER_ROLES = ["All", "Student", "Faculty", "Peon", "Admin", "Super Admin"];
const FILTER_STATUSES = ["All", "Active", "Inactive"];
const PAGE_LIMIT = 8;

const EMPTY_FORM = {
  fullName: "",
  loginId: "",
  email: "",
  password: "",
  role: "Student",
  department: "",
  phoneNumber: "",
};

function UserManagement({ api, onUnauthorized }) {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [refreshKey, setRefreshKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [pageMessage, setPageMessage] = useState("");
  const [pageError, setPageError] = useState("");

  // Add / Edit modal state
  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const firstInputRef = useRef(null);

  // Deactivate confirmation dialog state
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  // Fetch users whenever filters, page, or refreshKey change
  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem("campuscare_token");

    const loadUsers = async () => {
      setLoading(true);
      try {
        const params = {
          page,
          limit: PAGE_LIMIT,
        };
        if (appliedSearch) params.search = appliedSearch;
        if (roleFilter !== "All") params.role = roleFilter;
        if (statusFilter !== "All") params.status = statusFilter;

        const response = await api.get("/auth/users", {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });

        if (!active) return;
        setUsers(Array.isArray(response.data?.users) ? response.data.users : []);
        setTotal(response.data?.total ?? 0);
        setTotalPages(response.data?.totalPages ?? 1);
        setPageError("");
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          onUnauthorized();
          return;
        }
        setPageError(err.response?.data?.message || "Unable to fetch users.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, [api, page, appliedSearch, roleFilter, statusFilter, refreshKey, onUnauthorized]);

  // Focus first field when modal opens & allow Escape to close dialogs
  useEffect(() => {
    if (modalMode && firstInputRef.current) {
      firstInputRef.current.focus();
    }

    if (!modalMode && !deactivateTarget) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (modalMode && !formSaving) {
          setModalMode(null);
          setEditingUser(null);
          setFormError("");
        } else if (deactivateTarget && !statusUpdatingId) {
          setDeactivateTarget(null);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalMode, deactivateTarget, formSaving, statusUpdatingId]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setAppliedSearch("");
    setRoleFilter("All");
    setStatusFilter("All");
    setPage(1);
  };

  const openAddModal = () => {
    setPageMessage("");
    setPageError("");
    setFormError("");
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setModalMode("add");
  };

  const openEditModal = (userItem) => {
    setPageMessage("");
    setPageError("");
    setFormError("");
    setEditingUser(userItem);
    setForm({
      fullName: userItem.fullName || "",
      loginId: userItem.loginId || "",
      email: userItem.email || "",
      password: "",
      role: ASSIGNABLE_ROLES.includes(userItem.role) ? userItem.role : "Student",
      department: userItem.department || "",
      phoneNumber: userItem.phoneNumber || "",
    });
    setModalMode("edit");
  };

  const closeModal = () => {
    if (formSaving) return;
    setModalMode(null);
    setEditingUser(null);
    setFormError("");
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSaving(true);
    const token = sessionStorage.getItem("campuscare_token");

    try {
      if (modalMode === "add") {
        const response = await api.post(
          "/auth/create-user",
          {
            fullName: form.fullName.trim(),
            loginId: form.loginId.trim(),
            email: form.email.trim(),
            password: form.password,
            role: form.role,
            department: form.department.trim(),
            phoneNumber: form.phoneNumber.trim(),
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setPageMessage(response.data?.message || "User created successfully.");
        setPage(1);
      } else if (modalMode === "edit" && editingUser) {
        const userId = editingUser._id || editingUser.id;
        const response = await api.put(
          `/auth/users/${userId}`,
          {
            fullName: form.fullName.trim(),
            loginId: form.loginId.trim(),
            email: form.email.trim(),
            role: form.role,
            department: form.department.trim(),
            phoneNumber: form.phoneNumber.trim(),
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setPageMessage(response.data?.message || "User updated successfully.");
      }

      setModalMode(null);
      setEditingUser(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        setModalMode(null);
        onUnauthorized();
        return;
      }
      setFormError(
        err.response?.data?.message || "Unable to save user. Please check the details."
      );
    } finally {
      setFormSaving(false);
    }
  };

  const updateStatus = async (userItem, nextStatus) => {
    const userId = userItem._id || userItem.id;
    setPageMessage("");
    setPageError("");
    setStatusUpdatingId(userId);
    const token = sessionStorage.getItem("campuscare_token");

    try {
      const response = await api.patch(
        `/auth/users/${userId}/status`,
        { accountStatus: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPageMessage(
        response.data?.message || `User ${nextStatus.toLowerCase()} successfully.`
      );
      setDeactivateTarget(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setDeactivateTarget(null);
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      setPageError(
        err.response?.data?.message || "Unable to update user status."
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const hasActiveFilters =
    appliedSearch !== "" || roleFilter !== "All" || statusFilter !== "All";

  return (
    <div className="sa-page">
      <section className="dashboard-card">
        <div className="section-heading sa-users-heading">
          <div>
            <span className="eyebrow">USER MANAGEMENT</span>
            <h3>Campus Users</h3>
          </div>
          <div className="sa-heading-actions">
            <button
              type="button"
              className="refresh-button"
              onClick={() => setRefreshKey((k) => k + 1)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              type="button"
              className="primary-button sa-add-btn"
              onClick={openAddModal}
            >
              + Add User
            </button>
          </div>
        </div>

        <form className="sa-toolbar" onSubmit={handleSearchSubmit}>
          <div className="sa-search-group">
            <label htmlFor="userSearch" className="sr-only">
              Search users
            </label>
            <input
              id="userSearch"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, Login ID, or email..."
            />
            <button type="submit" className="refresh-button">
              Search
            </button>
          </div>

          <div className="sa-filter-group">
            <label htmlFor="roleFilter" className="sr-only">
              Filter by role
            </label>
            <select
              id="roleFilter"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              {FILTER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === "All" ? "All Roles" : r}
                </option>
              ))}
            </select>

            <label htmlFor="statusFilter" className="sr-only">
              Filter by status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              {FILTER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === "All" ? "All Statuses" : s}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="text-button"
                onClick={handleClearFilters}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {pageMessage && (
          <div className="alert success-alert" role="status" style={{ marginTop: 0, marginBottom: "16px" }}>
            {pageMessage}
          </div>
        )}
        {pageError && (
          <div className="alert error-alert" role="alert" style={{ marginTop: 0, marginBottom: "16px" }}>
            {pageError}
          </div>
        )}

        {loading ? (
          <p className="empty-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">
            {hasActiveFilters
              ? "No users match your search or filters."
              : "No users found yet. Click Add User to create one."}
          </p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="sa-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department / Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const userId = item._id || item.id;
                    const isSuperAdmin = item.role === "Super Admin";
                    const isBusy = statusUpdatingId === userId;

                    return (
                      <tr key={userId}>
                        <td>
                          <div className="table-primary">{item.fullName}</div>
                          <div className="table-secondary">{item.loginId}</div>
                        </td>
                        <td>
                          <div className="table-email">{item.email}</div>
                          <span
                            className={`mini-badge ${
                              item.emailVerified
                                ? "badge-verified"
                                : "badge-unverified"
                            }`}
                          >
                            {item.emailVerified ? "Verified" : "Unverified"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`mini-badge badge-role ${
                              isSuperAdmin ? "badge-role-super" : ""
                            }`}
                          >
                            {item.role}
                          </span>
                        </td>
                        <td>
                          <div className="table-primary">
                            {item.department || "—"}
                          </div>
                          <div className="table-secondary">
                            {item.phoneNumber || "—"}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`mini-badge ${
                              item.accountStatus === "Active"
                                ? "badge-active"
                                : "badge-inactive"
                            }`}
                          >
                            {item.accountStatus}
                          </span>
                        </td>
                        <td>
                          {isSuperAdmin ? (
                            <span className="badge-protected">Protected</span>
                          ) : (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="table-btn"
                                onClick={() => openEditModal(item)}
                                disabled={isBusy}
                              >
                                Edit
                              </button>
                              {item.accountStatus === "Active" ? (
                                <button
                                  type="button"
                                  className="table-btn table-btn-danger"
                                  onClick={() => setDeactivateTarget(item)}
                                  disabled={isBusy}
                                >
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="table-btn table-btn-success"
                                  onClick={() => updateStatus(item, "Active")}
                                  disabled={isBusy}
                                >
                                  {isBusy ? "Saving..." : "Activate"}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="sa-pagination">
              <span className="sa-pagination-info">
                Showing {users.length} of {total} user(s) · Page {page} of{" "}
                {totalPages}
              </span>
              <div className="sa-pagination-buttons">
                <button
                  type="button"
                  className="refresh-button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="refresh-button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Add / Edit User Modal */}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="userModalTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="userModalTitle">
                {modalMode === "add" ? "Add New User" : "Edit User"}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={closeModal}
                aria-label="Close modal"
                disabled={formSaving}
              >
                ✕
              </button>
            </div>

            <form className="modal-form" onSubmit={handleFormSubmit}>
              <div className="complaint-form-grid">
                <div className="form-field">
                  <label htmlFor="modalFullName">Full Name *</label>
                  <input
                    ref={firstInputRef}
                    id="modalFullName"
                    value={form.fullName}
                    onChange={(e) => handleFieldChange("fullName", e.target.value)}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="modalLoginId">Login ID *</label>
                  <input
                    id="modalLoginId"
                    value={form.loginId}
                    onChange={(e) => handleFieldChange("loginId", e.target.value)}
                    placeholder="Letters, numbers, _ or -"
                    required
                  />
                </div>
              </div>

              <div className="complaint-form-grid">
                <div className="form-field">
                  <label htmlFor="modalEmail">Email *</label>
                  <input
                    id="modalEmail"
                    type="email"
                    value={form.email}
                    onChange={(e) => handleFieldChange("email", e.target.value)}
                    placeholder="user@college.edu"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="modalRole">Role *</label>
                  <select
                    id="modalRole"
                    value={form.role}
                    onChange={(e) => handleFieldChange("role", e.target.value)}
                    required
                  >
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {modalMode === "add" && (
                <div className="form-field">
                  <label htmlFor="modalPassword">Temporary Password *</label>
                  <input
                    id="modalPassword"
                    type="password"
                    value={form.password}
                    onChange={(e) => handleFieldChange("password", e.target.value)}
                    placeholder="Strong password"
                    autoComplete="new-password"
                    required
                  />
                  <span className="password-hint">
                    8+ characters with uppercase, lowercase, number, and symbol.
                  </span>
                </div>
              )}

              <div className="complaint-form-grid">
                <div className="form-field">
                  <label htmlFor="modalDepartment">Department</label>
                  <input
                    id="modalDepartment"
                    value={form.department}
                    onChange={(e) =>
                      handleFieldChange("department", e.target.value)
                    }
                    placeholder="e.g., Computer Engineering"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="modalPhone">Phone Number</label>
                  <input
                    id="modalPhone"
                    value={form.phoneNumber}
                    onChange={(e) =>
                      handleFieldChange("phoneNumber", e.target.value)
                    }
                    placeholder="10-digit mobile number"
                    maxLength={10}
                  />
                </div>
              </div>

              <p className="password-hint">
                {modalMode === "edit"
                  ? "Changing email or role ends active sessions. After an email change, the user verifies the new email during their next login OTP. Only 1 Admin account is allowed."
                  : "Super Admin cannot be created here. Only 1 Admin account is allowed."}
              </p>

              {formError && (
                <div className="alert error-alert" role="alert" style={{ marginTop: 0 }}>
                  {formError}
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="refresh-button"
                  onClick={closeModal}
                  disabled={formSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button sa-modal-submit"
                  disabled={formSaving}
                >
                  {formSaving
                    ? "Saving..."
                    : modalMode === "add"
                      ? "Create User"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate Confirmation Dialog */}
      {deactivateTarget && (
        <div
          className="modal-overlay"
          onClick={() => !statusUpdatingId && setDeactivateTarget(null)}
        >
          <div
            className="modal-card modal-card-sm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deactivateTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="deactivateTitle">Deactivate user?</h3>
            <p className="modal-description">
              Are you sure you want to deactivate{" "}
              <strong>{deactivateTarget.fullName}</strong> (
              {deactivateTarget.loginId})? They will not be able to log in, and
              all of their active sessions will be ended immediately.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="refresh-button"
                onClick={() => setDeactivateTarget(null)}
                disabled={Boolean(statusUpdatingId)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => updateStatus(deactivateTarget, "Inactive")}
                disabled={Boolean(statusUpdatingId)}
              >
                {statusUpdatingId ? "Deactivating..." : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserManagement;
