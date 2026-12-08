import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Clock3,
  CheckCircle2,
  XCircle,
  BriefcaseBusiness,
  Megaphone,
  UserRound,
  LogOut,
  RefreshCw,
  ArrowUpRight,
  GraduationCap,
  AlertCircle,
} from "lucide-react";
import { requestService } from "../services/requestService";
import { useAuth } from "../context/AuthCtx";
import "./StaffDashboardPage.css";

const statusClass = (status) =>
  String(status || "pending")
    .toLowerCase()
    .replaceAll(" ", "-");

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
};

const getRequestNumber = (request) =>
  request.requestNumber ||
  String(request._id || request.id || "")
    .slice(-7)
    .toUpperCase();

export default function StaffDashboardPage() {
  const { user, logoutUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await requestService.getManageRequests();
      const data = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.requests)
          ? response.requests
          : [];
      setRequests(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We couldn't load the requests. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const counts = useMemo(() => {
    const result = {
      pending: 0,
      inReview: 0,
      approved: 0,
      rejected: 0,
      completed: 0,
    };
    requests.forEach((request) => {
      if (request.status === "Pending") result.pending += 1;
      if (request.status === "In Review") result.inReview += 1;
      if (request.status === "Approved") result.approved += 1;
      if (request.status === "Rejected") result.rejected += 1;
      if (request.status === "Completed") result.completed += 1;
    });
    return result;
  }, [requests]);

  const recentRequests = useMemo(
    () =>
      [...requests]
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 6),
    [requests],
  );

  const firstName =
    user?.firstName || user?.name?.split(" ")[0] || "Staff Member";

  const navigation = [
    { label: "Dashboard", to: "/staff/dashboard", icon: LayoutDashboard },
    { label: "All Requests", to: "/staff/requests", icon: ClipboardList },
    {
      label: "Pending Requests",
      to: "/staff/requests?status=Pending",
      icon: Clock3,
    },
    {
      label: "In Review",
      to: "/staff/requests?status=In%20Review",
      icon: AlertCircle,
    },
    {
      label: "Approved",
      to: "/staff/requests?status=Approved",
      icon: CheckCircle2,
    },
    { label: "Rejected", to: "/staff/requests?status=Rejected", icon: XCircle },
    { label: "Services", to: "/staff/services", icon: BriefcaseBusiness },
    { label: "Announcements", to: "/staff/announcements", icon: Megaphone },
    { label: "My Profile", to: "/staff/profile", icon: UserRound },
  ];

  return (
    <div className="staff-dashboard-shell">
      <aside className="staff-sidebar">
        <Link to="/staff/dashboard" className="staff-brand">
          <span className="staff-brand-mark">
            <GraduationCap size={23} />
          </span>
          <span>
            <strong>UniPortal</strong>
            <small>STAFF WORKSPACE</small>
          </span>
        </Link>

        <div className="staff-nav-caption">WORKSPACE</div>
        <nav className="staff-side-nav" aria-label="Staff navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={label}
              to={to}
              end={label === "Dashboard"}
              className={({ isActive }) =>
                `staff-nav-link${isActive ? " active" : ""}`
              }
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
              {label === "Pending Requests" && counts.pending > 0 && (
                <b className="staff-nav-count">{counts.pending}</b>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="staff-sidebar-bottom">
          <div className="staff-user-mini">
            <span className="staff-avatar">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span className="staff-user-copy">
              <strong>{firstName}</strong>
              <small>Staff Account</small>
            </span>
          </div>
          <button className="staff-logout" onClick={logoutUser} type="button">
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <main className="staff-dashboard-main">
        <header className="staff-dashboard-topbar">
          <div>
            <span className="staff-breadcrumb">Staff Workspace /</span>
            <strong>Dashboard</strong>
          </div>
          <div className="staff-topbar-user">
            <span className="staff-avatar small">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span>{firstName}</span>
          </div>
        </header>

        <section className="staff-dashboard-content">
          <div className="staff-welcome-row">
            <div>
              <span className="staff-section-kicker">OVERVIEW</span>
              <h1>Good to see you, {firstName}.</h1>
              <p>
                Here’s what’s happening with student service requests today.
              </p>
            </div>
            <button
              className="staff-refresh-button"
              type="button"
              onClick={loadRequests}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "staff-spinning" : ""}
              />{" "}
              Refresh data
            </button>
          </div>

          {error && (
            <div className="staff-dashboard-error" role="alert">
              {error}
            </div>
          )}

          <div className="staff-metrics-grid">
            <article className="staff-metric-card total">
              <span className="staff-metric-icon">
                <ClipboardList size={20} />
              </span>
              <span className="staff-metric-label">Total Requests</span>
              <strong>{loading ? "—" : requests.length}</strong>
              <small>All submitted requests</small>
            </article>
            <article className="staff-metric-card pending">
              <span className="staff-metric-icon">
                <Clock3 size={20} />
              </span>
              <span className="staff-metric-label">Pending</span>
              <strong>{loading ? "—" : counts.pending}</strong>
              <small>Waiting for review</small>
            </article>
            <article className="staff-metric-card reviewing">
              <span className="staff-metric-icon">
                <AlertCircle size={20} />
              </span>
              <span className="staff-metric-label">In Review</span>
              <strong>{loading ? "—" : counts.inReview}</strong>
              <small>Currently being reviewed</small>
            </article>
            <article className="staff-metric-card approved">
              <span className="staff-metric-icon">
                <CheckCircle2 size={20} />
              </span>
              <span className="staff-metric-label">Approved</span>
              <strong>{loading ? "—" : counts.approved}</strong>
              <small>Accepted requests</small>
            </article>
            <article className="staff-metric-card rejected">
              <span className="staff-metric-icon">
                <XCircle size={20} />
              </span>
              <span className="staff-metric-label">Rejected</span>
              <strong>{loading ? "—" : counts.rejected}</strong>
              <small>Declined requests</small>
            </article>
          </div>

          <div className="staff-dashboard-columns">
            <section className="staff-panel staff-recent-panel">
              <div className="staff-panel-heading">
                <div>
                  <h2>Recent Requests</h2>
                  <p>Latest requests submitted by students</p>
                </div>
                <Link to="/staff/requests" className="staff-view-all">
                  View all <ArrowUpRight size={15} />
                </Link>
              </div>

              {loading ? (
                <div className="staff-table-state">Loading requests…</div>
              ) : recentRequests.length === 0 ? (
                <div className="staff-table-state">
                  No student requests have been submitted yet.
                </div>
              ) : (
                <div className="staff-table-wrap">
                  <table className="staff-recent-table">
                    <thead>
                      <tr>
                        <th>REQUEST</th>
                        <th>STUDENT</th>
                        <th>SERVICE</th>
                        <th>DATE</th>
                        <th>STATUS</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRequests.map((request) => (
                        <tr
                          key={
                            request._id ||
                            request.id ||
                            getRequestNumber(request)
                          }
                        >
                          <td>
                            <strong>#{getRequestNumber(request)}</strong>
                          </td>
                          <td>{request.studentName || "Student"}</td>
                          <td>
                            {request.serviceName ||
                              request.service?.title ||
                              "—"}
                          </td>
                          <td>{formatDate(request.createdAt)}</td>
                          <td>
                            <span
                              className={`staff-status-pill ${statusClass(request.status)}`}
                            >
                              {request.status || "Pending"}
                            </span>
                          </td>
                          <td>
                            <Link
                              className="staff-row-link"
                              to="/staff/requests"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="staff-panel staff-quick-panel">
              <div className="staff-panel-heading">
                <div>
                  <h2>Quick Access</h2>
                  <p>Jump to a workspace section</p>
                </div>
              </div>
              <Link to="/staff/requests" className="staff-quick-link">
                <span className="quick-icon">
                  <ClipboardList size={19} />
                </span>
                <span>
                  <strong>Manage Requests</strong>
                  <small>Review and update student requests</small>
                </span>
                <ArrowUpRight size={16} />
              </Link>
              <Link to="/staff/services" className="staff-quick-link">
                <span className="quick-icon">
                  <BriefcaseBusiness size={19} />
                </span>
                <span>
                  <strong>Manage Services</strong>
                  <small>Update available university services</small>
                </span>
                <ArrowUpRight size={16} />
              </Link>
              <Link to="/staff/announcements" className="staff-quick-link">
                <span className="quick-icon">
                  <Megaphone size={19} />
                </span>
                <span>
                  <strong>Announcements</strong>
                  <small>Publish important updates</small>
                </span>
                <ArrowUpRight size={16} />
              </Link>
              <div className="staff-completed-note">
                <CheckCircle2 size={18} />
                <span>
                  <strong>{loading ? "—" : counts.completed} completed</strong>
                  <small>Requests marked as completed</small>
                </span>
              </div>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
