import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { requestService } from "../services/requestService";

const STATUS_STYLES = {
  Pending: { bg: "#fef3c7", color: "#92400e", border: "#fde68a" },
  "In Review": { bg: "#dbeafe", color: "#1e40af", border: "#bfdbfe" },
  Approved: { bg: "#d1fae5", color: "#065f46", border: "#a7f3d0" },
  Completed: { bg: "#ecfdf5", color: "#047857", border: "#6ee7b7" },
  Rejected: { bg: "#fee2e2", color: "#991b1b", border: "#fecaca" },
  Cancelled: { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
};

const formatDate = (isoString) => {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return "";
  }
};

export default function RequestsPage() {
  const location = useLocation();
  const justSubmitted = location.state?.justSubmitted || false;
  const submittedNumber = location.state?.requestNumber || "";
  const submittedCount = Number(location.state?.submittedCount) || 1;
  const requestNumbers = Array.isArray(location.state?.requestNumbers)
    ? location.state.requestNumbers
    : [];

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await requestService.getMyRequests();
        setRequests(response.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  const handleCancelRequest = async (id) => {
    setCancellingId(id);
    setCancelError("");
    try {
      const response = await requestService.cancelRequest(id);
      const updated = response.data;
      setRequests((prev) =>
        prev.map((item) => (item._id === id ? updated : item)),
      );
      setConfirmCancelId(null);
    } catch (err) {
      setCancelError(
        err.response?.data?.message || "Failed to cancel request.",
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          My Service Requests{" "}
          <span style={styles.titleCount}>({requests.length})</span>
        </h1>
        <p style={styles.subtitle}>
          View and manage service requests submitted by{" "}
          <strong>
            {/* {user?.firstName} {user?.lastName} */}
            You
          </strong>
          .
        </p>
      </div>

      {justSubmitted && (
        <div style={styles.successBanner}>
          ✓{" "}
          {submittedCount > 1 ? (
            <>
              <strong>{submittedCount}</strong> service requests (
              {requestNumbers.map((num) => `#${num}`).join(", ")}) have been
              submitted to Staff!
            </>
          ) : (
            <>
              Your request{" "}
              {submittedNumber ? <strong>#{submittedNumber}</strong> : ""} has
              been submitted to Staff!
            </>
          )}
        </div>
      )}

      {cancelError && <div style={styles.errorBanner}>{cancelError}</div>}

      {loading ? (
        <div style={styles.stateCard}>Loading requests...</div>
      ) : error ? (
        <div style={styles.errorCard}>{error}</div>
      ) : requests.length === 0 ? (
        <div style={styles.emptyCard}>
          <h2 style={styles.emptyTitle}>No requests found</h2>
          <p style={styles.emptyText}>
            Add services to your cart and click <strong>Submit</strong> to
            submit a request.
          </p>
          <Link to="/cart" style={styles.primaryBtn}>
            Go to Cart
          </Link>
        </div>
      ) : (
        <div style={styles.list}>
          {requests.map((request) => {
            const statusStyle =
              STATUS_STYLES[request.status] || STATUS_STYLES.Pending;
            const services = Array.isArray(request.services)
              ? request.services
              : [];
            const totalFee = Number(request.totalFee) || 0;
            const isPending = request.status === "Pending";
            const isConfirming = confirmCancelId === request._id;
            const isCancelling = cancellingId === request._id;

            return (
              <article key={request._id} style={styles.card}>
                <div style={styles.cardTop}>
                  <div>
                    <div style={styles.titleRow}>
                      <Link
                        to={`/requests/${request._id}`}
                        style={styles.cardTitleLink}
                      >
                        {request.serviceName}
                      </Link>
                      {request.requestNumber && (
                        <span style={styles.numberPill}>
                          #{request.requestNumber}
                        </span>
                      )}
                    </div>
                    <p style={styles.cardMeta}>
                      Submitted on {formatDate(request.createdAt)}
                      {request.studentId
                        ? ` • Student ID: ${request.studentId}`
                        : ""}
                    </p>
                  </div>

                  <span
                    style={{
                      ...styles.statusBadge,
                      backgroundColor: statusStyle.bg,
                      color: statusStyle.color,
                      borderColor: statusStyle.border,
                    }}
                  >
                    {request.status}
                  </span>
                </div>

                {services.length > 0 ? (
                  <div style={styles.servicesBox}>
                    {services.map((srv, idx) => {
                      const fee = Number(srv.fee) || 0;
                      return (
                        <div
                          key={`${srv.serviceId}-${idx}`}
                          style={{
                            ...styles.serviceRow,
                            borderBottom:
                              idx === services.length - 1
                                ? "none"
                                : "1px solid #e2e8f0",
                          }}
                        >
                          <span style={styles.serviceName}>{srv.title}</span>
                          <span style={styles.serviceFee}>
                            {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={styles.desc}>
                    {request.description?.length > 100
                      ? `${request.description.substring(0, 100)}...`
                      : request.description}
                  </p>
                )}

                {request.staffNote && (
                  <div style={styles.staffNoteBox}>
                    <strong>Staff Note:</strong> {request.staffNote}
                  </div>
                )}

                <div style={styles.cardFooter}>
                  <span style={styles.footerInfo}>
                    {services.length > 0
                      ? `${services.length} ${
                          services.length === 1 ? "service" : "services"
                        } • Total: ${
                          totalFee > 0 ? `EGP ${totalFee.toFixed(2)}` : "FREE"
                        }`
                      : "Service Request"}
                    {Array.isArray(request.formResponses) &&
                    request.formResponses.length > 0
                      ? ` • ${request.formResponses.length} form ${
                          request.formResponses.length === 1 ? "field" : "fields"
                        }`
                      : ""}
                  </span>

                  <div style={styles.footerActions}>
                    {isPending && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmCancelId(request._id);
                          setCancelError("");
                        }}
                        style={styles.cancelBtn}
                      >
                        Cancel Request
                      </button>
                    )}

                    {isPending && isConfirming && (
                      <div style={styles.confirmRow}>
                        <span style={styles.confirmText}>Cancel?</span>
                        <button
                          type="button"
                          onClick={() => handleCancelRequest(request._id)}
                          disabled={isCancelling}
                          style={styles.confirmYesBtn}
                        >
                          {isCancelling ? "Cancelling..." : "Yes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          disabled={isCancelling}
                          style={styles.confirmNoBtn}
                        >
                          No
                        </button>
                      </div>
                    )}

                    <Link
                      to={`/requests/${request._id}`}
                      style={styles.detailsLink}
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

const styles = {
  page: {
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    marginBottom: "1.5rem",
  },
  title: {
    margin: 0,
    fontSize: "1.9rem",
    fontWeight: "800",
    color: "#1A3E6C",
    letterSpacing: "-0.02em",
  },
  titleCount: {
    fontWeight: "600",
    fontSize: "1.25rem",
    color: "#3D6DA3",
  },
  subtitle: {
    margin: "0.45rem 0 0",
    color: "#3D6DA3",
    fontSize: "1rem",
    fontWeight: "500",
  },
  successBanner: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #10b981",
    color: "#065f46",
    borderRadius: "12px",
    padding: "0.95rem 1.2rem",
    marginBottom: "1.25rem",
    fontSize: "0.98rem",
    fontWeight: "600",
  },
  errorBanner: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    borderRadius: "12px",
    padding: "0.85rem 1.1rem",
    marginBottom: "1.25rem",
    fontSize: "0.95rem",
    fontWeight: "600",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "2.25rem",
    textAlign: "center",
    color: "#3D6DA3",
    fontWeight: "600",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "14px",
    padding: "1.25rem",
    color: "#991b1b",
    fontWeight: "600",
  },
  emptyCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "3rem 1.75rem",
    textAlign: "center",
  },
  emptyTitle: {
    margin: "0 0 0.5rem",
    color: "#1A3E6C",
    fontSize: "1.3rem",
    fontWeight: "800",
  },
  emptyText: {
    margin: "0 auto 1.5rem",
    maxWidth: "460px",
    color: "#475569",
    fontSize: "1rem",
    lineHeight: 1.55,
  },
  primaryBtn: {
    display: "inline-block",
    padding: "0.75rem 1.4rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    textDecoration: "none",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "0.95rem",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
  },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: "0.95rem",
    padding: "1.4rem 1.5rem",
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    color: "#0f172a",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.6rem",
  },
  cardTitleLink: {
    fontSize: "1.18rem",
    fontWeight: "800",
    color: "#1A3E6C",
    textDecoration: "none",
  },
  numberPill: {
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    padding: "0.18rem 0.55rem",
    borderRadius: "6px",
    fontSize: "0.8rem",
    fontWeight: "700",
  },
  cardMeta: {
    margin: "0.28rem 0 0",
    fontSize: "0.88rem",
    color: "#64748b",
    fontWeight: "500",
  },
  statusBadge: {
    padding: "0.35rem 0.85rem",
    borderRadius: "999px",
    border: "1px solid",
    fontSize: "0.85rem",
    fontWeight: "700",
  },
  servicesBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "0.2rem 1rem",
  },
  serviceRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    padding: "0.65rem 0",
  },
  serviceName: {
    fontWeight: "600",
    color: "#1A3E6C",
    fontSize: "0.95rem",
  },
  serviceFee: {
    fontWeight: "700",
    color: "#1A3E6C",
    fontSize: "0.92rem",
    whiteSpace: "nowrap",
  },
  desc: {
    margin: 0,
    color: "#475569",
    fontSize: "0.95rem",
    lineHeight: 1.5,
  },
  cardFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  footerInfo: {
    fontSize: "0.92rem",
    color: "#3D6DA3",
    fontWeight: "700",
  },
  footerActions: {
    display: "flex",
    alignItems: "center",
    gap: "0.85rem",
    flexWrap: "wrap",
  },
  cancelBtn: {
    padding: "0.4rem 0.85rem",
    backgroundColor: "#fef2f2",
    color: "#b91c1c",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    fontSize: "0.85rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  confirmRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.4rem",
  },
  confirmText: {
    fontSize: "0.85rem",
    color: "#991b1b",
    fontWeight: "700",
  },
  confirmYesBtn: {
    padding: "0.35rem 0.7rem",
    backgroundColor: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.82rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  confirmNoBtn: {
    padding: "0.35rem 0.7rem",
    backgroundColor: "#ffffff",
    color: "#475569",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "0.82rem",
    fontWeight: "600",
    cursor: "pointer",
  },
  detailsLink: {
    color: "#1A3E6C",
    fontWeight: "700",
    fontSize: "0.95rem",
    textDecoration: "none",
  },
  staffNoteBox: {
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    borderRadius: "8px",
    padding: "0.55rem 0.85rem",
    fontSize: "0.88rem",
    color: "#1A3E6C",
  },
};
