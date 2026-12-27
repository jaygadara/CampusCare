import { useCallback, useEffect, useState } from "react";

const CATEGORIES = [
  "Electrical Problems",
  "Water Supply",
  "Classroom Problems",
  "Laboratory Problems",
  "Computer and Network Problems",
  "Cleaning and Hygiene",
  "Washroom Problems",
  "Furniture Problems",
  "Infrastructure Problems",
  "Other",
];

const STATUSES = ["Pending", "In Progress", "Resolved"];

const statusClassName = (status) => {
  if (status === "In Progress") return "status-badge status-in-progress";
  if (status === "Resolved") return "status-badge status-resolved";
  return "status-badge status-pending";
};

function ComplaintsSection({ api, user, onUnauthorized }) {
  const isAdmin = ["Admin", "Super Admin"].includes(user.role);
  const isStaff = ["Faculty", "Peon"].includes(user.role);
  const currentUserId = user.id || user._id;

  const [complaints, setComplaints] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [staffTab, setStaffTab] = useState("all"); // "all" | "mine" | "assigned"

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [assigningId, setAssigningId] = useState(null);
  const [assignRoleDraft, setAssignRoleDraft] = useState({});
  const [assignStaffDraft, setAssignStaffDraft] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getAuthHeaders = useCallback(() => {
    const token = sessionStorage.getItem("campuscare_token");
    return { Authorization: `Bearer ${token}` };
  }, []);

  const handleRequestError = useCallback(
    (err, fallback) => {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.response?.data?.message || fallback);
    },
    [onUnauthorized]
  );

  const isAssignedToMe = (complaint) =>
    Boolean(
      complaint.assignedTo &&
        (complaint.assignedTo._id === currentUserId ||
          complaint.assignedTo.id === currentUserId ||
          complaint.assignedTo.loginId === user.loginId)
    );

  const isCreatedByMe = (complaint) =>
    Boolean(
      complaint.createdBy &&
        (complaint.createdBy._id === currentUserId ||
          complaint.createdBy.id === currentUserId ||
          complaint.createdBy.loginId === user.loginId)
    );

  const fetchComplaints = useCallback(async () => {
    setLoadingList(true);
    setError("");

    try {
      const requests = [api.get("/complaints", { headers: getAuthHeaders() })];
      if (isAdmin) {
        requests.push(
          api.get("/complaints/assignable-staff", { headers: getAuthHeaders() })
        );
      }

      const [complaintsRes, staffRes] = await Promise.all(requests);
      setComplaints(
        Array.isArray(complaintsRes.data) ? complaintsRes.data : []
      );
      if (staffRes) {
        setStaffList(
          Array.isArray(staffRes.data?.staff) ? staffRes.data.staff : []
        );
      }
    } catch (err) {
      handleRequestError(err, "Unable to load complaints.");
    } finally {
      setLoadingList(false);
    }
  }, [api, isAdmin, getAuthHeaders, handleRequestError]);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const requests = [
          api.get("/complaints", { headers: getAuthHeaders() }),
        ];
        if (isAdmin) {
          requests.push(
            api.get("/complaints/assignable-staff", {
              headers: getAuthHeaders(),
            })
          );
        }

        const [complaintsRes, staffRes] = await Promise.all(requests);
        if (!active) return;

        setComplaints(
          Array.isArray(complaintsRes.data) ? complaintsRes.data : []
        );
        if (staffRes) {
          setStaffList(
            Array.isArray(staffRes.data?.staff) ? staffRes.data.staff : []
          );
        }
        setError("");
      } catch (err) {
        if (active) {
          handleRequestError(err, "Unable to load complaints.");
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    };

    loadInitial();

    return () => {
      active = false;
    };
  }, [api, isAdmin, getAuthHeaders, handleRequestError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);

    try {
      const response = await api.post(
        "/complaints",
        {
          title: title.trim(),
          category,
          location: location.trim(),
          description: description.trim(),
        },
        { headers: getAuthHeaders() }
      );

      if (response.data?.complaint) {
        setComplaints((prev) => [response.data.complaint, ...prev]);
      } else {
        await fetchComplaints();
      }

      setTitle("");
      setCategory(CATEGORIES[0]);
      setLocation("");
      setDescription("");
      setMessage(response.data?.message || "Complaint submitted successfully.");
    } catch (err) {
      handleRequestError(err, "Unable to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignChange = async (complaintId, staffId) => {
    setMessage("");
    setError("");
    setAssigningId(complaintId);

    try {
      const response = await api.patch(
        `/complaints/${complaintId}/assign`,
        { assignedTo: staffId || null },
        { headers: getAuthHeaders() }
      );

      setComplaints((prev) =>
        prev.map((item) =>
          item._id === complaintId ? response.data.complaint : item
        )
      );
      setAssignRoleDraft((prev) => {
        const next = { ...prev };
        delete next[complaintId];
        return next;
      });
      setAssignStaffDraft((prev) => {
        const next = { ...prev };
        delete next[complaintId];
        return next;
      });
      setMessage(response.data?.message || "Complaint assignment updated.");
    } catch (err) {
      handleRequestError(err, "Unable to assign complaint.");
    } finally {
      setAssigningId(null);
    }
  };

  const handleStatusChange = async (complaintId, nextStatus) => {
    setMessage("");
    setError("");
    setUpdatingId(complaintId);

    try {
      const response = await api.patch(
        `/complaints/${complaintId}/status`,
        { status: nextStatus },
        { headers: getAuthHeaders() }
      );

      setComplaints((prev) =>
        prev.map((item) =>
          item._id === complaintId ? response.data.complaint : item
        )
      );
      setMessage(response.data?.message || "Complaint status updated.");
    } catch (err) {
      handleRequestError(err, "Unable to update complaint status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleComplaints = isStaff
    ? complaints.filter((c) => {
        if (staffTab === "assigned") return isAssignedToMe(c);
        if (staffTab === "mine") return isCreatedByMe(c);
        return true;
      })
    : complaints;

  const pendingCount = visibleComplaints.filter(
    (c) => c.status === "Pending"
  ).length;
  const inProgressCount = visibleComplaints.filter(
    (c) => c.status === "In Progress"
  ).length;
  const resolvedCount = visibleComplaints.filter(
    (c) => c.status === "Resolved"
  ).length;

  const assignedCount = isStaff
    ? complaints.filter((c) => isAssignedToMe(c)).length
    : 0;
  const mineCount = isStaff
    ? complaints.filter((c) => isCreatedByMe(c)).length
    : 0;

  return (
    <div className="complaints-wrapper">
      {!isAdmin && (
        <section className="dashboard-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SUBMIT A CONCERN</span>
              <h3>New Complaint</h3>
            </div>
          </div>

          <form className="complaint-form" onSubmit={handleSubmit}>
            <div className="complaint-form-grid">
              <div className="form-field">
                <label htmlFor="complaintTitle">Title</label>
                <input
                  id="complaintTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fan not working in Room 204"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="complaintCategory">Category</label>
                <select
                  id="complaintCategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="complaintLocation">Location</label>
              <input
                id="complaintLocation"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Building B, 2nd Floor, Room 204"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="complaintDescription">Description</label>
              <textarea
                id="complaintDescription"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly..."
                required
              />
            </div>

            <button
              className="primary-button complaint-submit-btn"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Complaint"}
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
      )}

      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {isAdmin
                ? "COMPLAINT MANAGEMENT"
                : isStaff
                  ? "COMPLAINTS & ASSIGNED TASKS"
                  : "TRACK STATUS"}
            </span>
            <h3>
              {isAdmin
                ? "All Complaints"
                : isStaff
                  ? "Complaints & Tasks"
                  : "My Complaints"}
            </h3>
          </div>
          <button
            type="button"
            className="refresh-button"
            onClick={fetchComplaints}
            disabled={loadingList}
          >
            {loadingList ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {isStaff && (
          <div className="filter-tabs" role="tablist" aria-label="Complaint view">
            <button
              type="button"
              role="tab"
              aria-selected={staffTab === "all"}
              className={`filter-tab ${staffTab === "all" ? "filter-tab-active" : ""}`}
              onClick={() => setStaffTab("all")}
            >
              All ({complaints.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={staffTab === "assigned"}
              className={`filter-tab ${staffTab === "assigned" ? "filter-tab-active" : ""}`}
              onClick={() => setStaffTab("assigned")}
            >
              Assigned to Me ({assignedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={staffTab === "mine"}
              className={`filter-tab ${staffTab === "mine" ? "filter-tab-active" : ""}`}
              onClick={() => setStaffTab("mine")}
            >
              My Complaints ({mineCount})
            </button>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-box">
            <span>Total</span>
            <strong>{visibleComplaints.length}</strong>
          </div>
          <div className="stat-box">
            <span>Pending</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="stat-box">
            <span>In Progress</span>
            <strong>{inProgressCount}</strong>
          </div>
          <div className="stat-box">
            <span>Resolved</span>
            <strong>{resolvedCount}</strong>
          </div>
        </div>

        {isAdmin && message && (
          <div
            className="alert success-alert"
            role="status"
            style={{ marginTop: 0, marginBottom: "16px" }}
          >
            {message}
          </div>
        )}
        {isAdmin && error && (
          <div
            className="alert error-alert"
            role="alert"
            style={{ marginTop: 0, marginBottom: "16px" }}
          >
            {error}
          </div>
        )}

        {loadingList ? (
          <p className="empty-state">Loading complaints...</p>
        ) : visibleComplaints.length === 0 ? (
          <p className="empty-state">
            {isAdmin
              ? "No complaints submitted yet."
              : isStaff && staffTab === "assigned"
                ? "No tasks have been assigned to you yet."
                : "No complaints found yet. Use the form above to submit one."}
          </p>
        ) : (
          <div className="complaint-list">
            {visibleComplaints.map((complaint) => {
              const assignedToMe = isStaff && isAssignedToMe(complaint);
              const canUpdateStatus = isAdmin || assignedToMe;

              return (
                <article key={complaint._id} className="complaint-item">
                  <div className="complaint-item-header">
                    <div>
                      <div className="complaint-title-row">
                        <h4>{complaint.title}</h4>
                        {assignedToMe && (
                          <span className="mini-badge assigned-badge">
                            Assigned Task
                          </span>
                        )}
                      </div>
                      <div className="complaint-meta">
                        <span>{complaint.category}</span>
                        <span>•</span>
                        <span>{complaint.location}</span>
                        <span>•</span>
                        <span>
                          {new Date(complaint.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <span className={statusClassName(complaint.status)}>
                      {complaint.status}
                    </span>
                  </div>

                  <p className="complaint-description">
                    {complaint.description}
                  </p>

                  <div className="complaint-item-footer">
                    <div className="complaint-people">
                      <span className="complaint-submitter">
                        Submitted by:{" "}
                        <strong>
                          {complaint.createdBy?.fullName || "Unknown"}
                        </strong>
                        {complaint.createdBy?.loginId
                          ? ` (${complaint.createdBy.loginId} · ${complaint.createdBy.role})`
                          : ""}
                      </span>

                      <span className="complaint-submitter">
                        Assigned to:{" "}
                        <strong>
                          {complaint.assignedTo
                            ? `${complaint.assignedTo.fullName} (${complaint.assignedTo.role})`
                            : "Not assigned yet"}
                        </strong>
                      </span>
                    </div>

                    <div className="complaint-controls">
                      {isAdmin && (() => {
                        const currentAssignedId = complaint.assignedTo?._id || "";
                        const currentAssignedRole = complaint.assignedTo?.role || "";
                        const selectedRole =
                          assignRoleDraft[complaint._id] !== undefined
                            ? assignRoleDraft[complaint._id]
                            : currentAssignedRole;
                        const selectedPersonId =
                          assignStaffDraft[complaint._id] !== undefined
                            ? assignStaffDraft[complaint._id]
                            : selectedRole === currentAssignedRole
                              ? currentAssignedId
                              : "";
                        const roleMembers = staffList.filter(
                          (staff) => staff.role === selectedRole
                        );
                        const isAssignBusy = assigningId === complaint._id;
                        const wantsUnassign =
                          selectedRole === "" && currentAssignedId !== "";
                        const wantsAssign =
                          selectedRole !== "" &&
                          selectedPersonId !== "" &&
                          selectedPersonId !== currentAssignedId;

                        return (
                          <div className="assign-group">
                            <div className="status-control">
                              <label htmlFor={`assign-role-${complaint._id}`}>
                                Assign Role:
                              </label>
                              <select
                                id={`assign-role-${complaint._id}`}
                                value={selectedRole}
                                disabled={isAssignBusy}
                                onChange={(e) => {
                                  const nextRole = e.target.value;
                                  setAssignRoleDraft((prev) => ({
                                    ...prev,
                                    [complaint._id]: nextRole,
                                  }));
                                  setAssignStaffDraft((prev) => ({
                                    ...prev,
                                    [complaint._id]:
                                      nextRole === currentAssignedRole
                                        ? currentAssignedId
                                        : "",
                                  }));
                                }}
                              >
                                <option value="">Unassigned</option>
                                <option value="Faculty">Faculty</option>
                                <option value="Peon">Peon</option>
                              </select>
                            </div>

                            {selectedRole !== "" && (
                              <div className="status-control">
                                <label htmlFor={`assign-person-${complaint._id}`}>
                                  Select {selectedRole}:
                                </label>
                                <select
                                  id={`assign-person-${complaint._id}`}
                                  value={selectedPersonId}
                                  disabled={isAssignBusy || roleMembers.length === 0}
                                  onChange={(e) =>
                                    setAssignStaffDraft((prev) => ({
                                      ...prev,
                                      [complaint._id]: e.target.value,
                                    }))
                                  }
                                >
                                  <option value="">
                                    {roleMembers.length === 0
                                      ? `No active ${selectedRole} found`
                                      : `Select ${selectedRole}`}
                                  </option>
                                  {roleMembers.map((staff) => (
                                    <option key={staff._id} value={staff._id}>
                                      {staff.fullName}
                                      {staff.department
                                        ? ` (${staff.loginId} · ${staff.department})`
                                        : ` (${staff.loginId})`}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {(wantsAssign || wantsUnassign) && (
                              <button
                                type="button"
                                className="assign-save-btn"
                                disabled={isAssignBusy}
                                onClick={() =>
                                  handleAssignChange(
                                    complaint._id,
                                    wantsUnassign ? null : selectedPersonId
                                  )
                                }
                              >
                                {isAssignBusy
                                  ? "Saving..."
                                  : wantsUnassign
                                    ? "Unassign"
                                    : "Assign"}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {canUpdateStatus && (
                        <div className="status-control">
                          <label htmlFor={`status-${complaint._id}`}>
                            Status:
                          </label>
                          <select
                            id={`status-${complaint._id}`}
                            value={complaint.status}
                            disabled={updatingId === complaint._id}
                            onChange={(e) =>
                              handleStatusChange(complaint._id, e.target.value)
                            }
                          >
                            {STATUSES.map((statusOption) => (
                              <option key={statusOption} value={statusOption}>
                                {statusOption}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default ComplaintsSection;
