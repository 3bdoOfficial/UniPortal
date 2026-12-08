import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { requestService } from "../services/requestService";
import { resolveImageUrl } from "../utils/imageUrl";

const STAFF_REVIEW_STATUSES = [
  "Pending",
  "In Review",
  "Approved",
  "Rejected",
  "Completed",
];

const FILTER_STATUSES = [
  "All",
  "Pending",
  "In Review",
  "Approved",
  "Completed",
  "Rejected",
  "Cancelled",
];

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

export default function StaffRequestsPage() {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const [draftEdits, setDraftEdits] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [brokenImages, setBrokenImages] = useState({});
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const fetchRequests = useCallback(async () => {
    const res = await requestService.getManageRequests();
    return Array.isArray(res?.data) ? res.data : [];
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchRequests();
      setRequests(data);
    } catch (err) {
      setLoadError(
        err.response?.data?.message || "Failed to load student requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchRequests]);

  useEffect(() => {
    setStatusFilter(searchParams.get("status") || "All");
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const initLoad = async () => {
      try {
        const data = await fetchRequests();
        if (!cancelled) {
          setRequests(data);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message || "Failed to load student requests.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    initLoad();
    return () => {
      cancelled = true;
    };
  }, [fetchRequests]);

  const stats = useMemo(() => {
    const counts = {
      All: requests.length,
      Pending: 0,
      "In Review": 0,
      Approved: 0,
      Completed: 0,
      Rejected: 0,
      Cancelled: 0,
    };
    for (const r of requests) {
      if (counts[r.status] !== undefined) {
        counts[r.status] += 1;
      }
    }
    return counts;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== "All" && req.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        req.requestNumber,
        req.serviceName,
        req.studentName,
        req.studentId,
        req.userEmail,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [requests, statusFilter, searchQuery]);

  const getDraft = (req) =>
    draftEdits[req._id] || {
      status: req.status,
      staffNote: req.staffNote || "",
    };

  const setDraft = (id, patch, baseReq) => {
    setDraftEdits((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {
          status: baseReq.status,
          staffNote: baseReq.staffNote || "",
        }),
        ...patch,
      },
    }));
  };

  const handleStatusSave = async (req) => {
    const draft = getDraft(req);
    setSavingId(req._id);
    setFeedback({ type: "", text: "" });

    try {
      const res = await requestService.updateRequestStatus(req._id, {
        status: draft.status,
        staffNote: draft.staffNote,
      });
      const updated = res.data;
      setRequests((prev) =>
        prev.map((item) => (item._id === req._id ? updated : item)),
      );
      setFeedback({
        type: "success",
        text: `Request #${updated.requestNumber || updated._id} updated to ${updated.status}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err.response?.data?.message || "Failed to update request status.",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section style={styles.page}>
      <header style={styles.hero}>
        <div>
          <span style={styles.heroEyebrow}>Staff Workspace</span>
          <h1 style={styles.heroTitle}>Student Service Requests</h1>
          <p style={styles.heroSubtitle}>
            Review submitted student forms, inspect uploaded images and payment
            receipts, and update request statuses.
          </p>
        </div>

        <button type="button" onClick={loadAll} style={styles.refreshBtn}>
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </header>

      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Total Requests</span>
          <span style={styles.statVal}>{stats.All}</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Pending</span>
          <span style={{ ...styles.statVal, color: "#b45309" }}>
            {stats.Pending}
          </span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>In Review</span>
          <span style={{ ...styles.statVal, color: "#1e40af" }}>
            {stats["In Review"]}
          </span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Approved / Completed</span>
          <span style={{ ...styles.statVal, color: "#047857" }}>
            {stats.Approved + stats.Completed}
          </span>
        </div>
      </div>

      {feedback.text && (
        <div
          style={{
            ...styles.banner,
            ...(feedback.type === "success"
              ? styles.bannerSuccess
              : styles.bannerError),
          }}
          role="status"
        >
          <span>
            {feedback.type === "success" && (
              <CheckCircle2
                size={16}
                style={{ marginRight: "8px", verticalAlign: "-3px" }}
              />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            style={styles.bannerClose}
            aria-label="Close message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div style={styles.toolbar}>
        <div style={styles.searchWrap}>
          <Search size={17} style={styles.searchIcon} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by request #, student name, ID, email, or service..."
            style={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={styles.clearSearchBtn}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div style={styles.filterPills}>
          {FILTER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                ...styles.filterPill,
                ...(statusFilter === st ? styles.filterPillActive : {}),
              }}
            >
              {st} ({stats[st] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={styles.stateCard}>
          <Loader2
            size={28}
            style={{ animation: "services-spin 0.9s linear infinite" }}
          />
          <p style={{ margin: "0.75rem 0 0" }}>Loading student requests...</p>
        </div>
      ) : loadError ? (
        <div style={styles.errorCard}>{loadError}</div>
      ) : filteredRequests.length === 0 ? (
        <div style={styles.stateCard}>
          <ClipboardList size={32} style={{ color: "#3D6DA3" }} />
          <h2 style={{ margin: "0.6rem 0 0.35rem", color: "#1A3E6C" }}>
            No Requests Found
          </h2>
          <p style={{ margin: 0, color: "#475569" }}>
            No student service requests match the current filter.
          </p>
        </div>
      ) : (
        <div style={styles.list}>
          {filteredRequests.map((req) => {
            const statusStyle =
              STATUS_STYLES[req.status] || STATUS_STYLES.Pending;
            const formResponses = Array.isArray(req.formResponses)
              ? req.formResponses
              : [];
            const receiptUrl = resolveImageUrl(req.imageUrl);
            const fee = Number(req.totalFee) || 0;
            const isExpanded = expandedId === req._id;
            const isCancelled = req.status === "Cancelled";
            const draft = getDraft(req);
            const isSaving = savingId === req._id;

            return (
              <article key={req._id} style={styles.card}>
                <div style={styles.cardTop}>
                  <div>
                    <div style={styles.titleRow}>
                      <h2 style={styles.cardTitle}>{req.serviceName}</h2>
                      {req.requestNumber && (
                        <span style={styles.numberPill}>
                          #{req.requestNumber}
                        </span>
                      )}
                    </div>

                    <div style={styles.studentMeta}>
                      <UserRound size={14} />
                      <span>
                        <strong>{req.studentName || "Student"}</strong>
                        {req.studentId ? ` • ID: ${req.studentId}` : ""}
                        {req.userEmail ? ` • ${req.userEmail}` : ""}
                      </span>
                    </div>

                    <div style={styles.dateMeta}>
                      Submitted {formatDate(req.createdAt)} • Fee:{" "}
                      <strong>
                        {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                      </strong>
                      {formResponses.length > 0
                        ? ` • ${formResponses.length} submitted field(s)`
                        : ""}
                      {" • "}
                      {receiptUrl ? (
                        <span style={{ color: "#047857", fontWeight: "700" }}>
                          Payment Receipt Attached
                        </span>
                      ) : fee > 0 ? (
                        <span style={{ color: "#b91c1c", fontWeight: "700" }}>
                          No Receipt Attached
                        </span>
                      ) : (
                        <span>Free Service</span>
                      )}
                    </div>
                  </div>

                  <div style={styles.topRight}>
                    <span
                      style={{
                        ...styles.statusBadge,
                        backgroundColor: statusStyle.bg,
                        color: statusStyle.color,
                        borderColor: statusStyle.border,
                      }}
                    >
                      {req.status}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : req._id)
                      }
                      style={styles.toggleBtn}
                    >
                      {isExpanded ? "Hide Details" : "Review Details"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div style={styles.expandedPanel}>
                    {formResponses.length === 0 && req.description && (
                      <div>
                        <h3 style={styles.subTitle}>Request Description</h3>
                        <div style={styles.responseBox}>
                          <div style={styles.responseVal}>{req.description}</div>
                        </div>
                      </div>
                    )}

                    {formResponses.length > 0 && (
                      <div>
                        <h3 style={styles.subTitle}>
                          Student Form Answers &amp; Images ({formResponses.length})
                        </h3>
                        <div style={styles.responsesGrid}>
                          {formResponses.map((resp, idx) => {
                            const fileUrl = resolveImageUrl(resp.fileUrl);
                            return (
                              <div
                                key={`${resp.fieldId}-${idx}`}
                                style={styles.responseBox}
                              >
                                <div style={styles.responseLabel}>
                                  {resp.label}
                                </div>
                                {resp.type === "file" ? (
                                  fileUrl ? (
                                    <div>
                                      <img
                                        src={fileUrl}
                                        alt={resp.label}
                                        style={styles.previewImg}
                                      />
                                      <a
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={styles.openLink}
                                      >
                                        <span>
                                          View Full Image (
                                          {resp.fileName || "File"})
                                        </span>
                                        <ExternalLink size={13} />
                                      </a>
                                    </div>
                                  ) : (
                                    <span style={styles.mutedText}>
                                      No file uploaded
                                    </span>
                                  )
                                ) : (
                                  <div style={styles.responseVal}>
                                    {resp.value || "—"}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <div style={styles.receiptHeaderRow}>
                        <h3 style={{ ...styles.subTitle, margin: 0 }}>
                          Payment Receipt (Manual Verification)
                        </h3>
                        <span style={styles.receiptFeeTag}>
                          Service Fee:{" "}
                          {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                        </span>
                      </div>

                      {receiptUrl ? (
                        <div style={styles.receiptBox}>
                          {!brokenImages[req._id] ? (
                            <a
                              href={receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Click to open full payment receipt"
                            >
                              <img
                                src={receiptUrl}
                                alt="Student payment receipt"
                                style={styles.previewImg}
                                onError={() =>
                                  setBrokenImages((prev) => ({
                                    ...prev,
                                    [req._id]: true,
                                  }))
                                }
                              />
                            </a>
                          ) : (
                            <p style={styles.receiptMissingText}>
                              Could not load the payment receipt image from the
                              server.
                            </p>
                          )}

                          <a
                            href={receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={styles.openLink}
                          >
                            <span>Open Full Payment Receipt</span>
                            <ExternalLink size={13} />
                          </a>
                        </div>
                      ) : fee > 0 ? (
                        <div style={styles.receiptWarningBox}>
                          No payment receipt image was attached for this paid
                          request.
                        </div>
                      ) : (
                        <div style={styles.responseBox}>
                          <span style={styles.mutedText}>
                            Free service — no payment receipt required.
                          </span>
                        </div>
                      )}
                    </div>

                    {!isCancelled ? (
                      <div style={styles.reviewBox}>
                        <h3 style={styles.subTitle}>Update Request Status</h3>
                        <div style={styles.reviewGrid}>
                          <div>
                            <label style={styles.reviewLabel}>Status</label>
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setDraft(
                                  req._id,
                                  { status: e.target.value },
                                  req,
                                )
                              }
                              disabled={isSaving}
                              style={styles.reviewInput}
                            >
                              {STAFF_REVIEW_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label style={styles.reviewLabel}>
                              Staff Note (Optional)
                            </label>
                            <input
                              type="text"
                              value={draft.staffNote}
                              onChange={(e) =>
                                setDraft(
                                  req._id,
                                  { staffNote: e.target.value },
                                  req,
                                )
                              }
                              placeholder="Reason for rejection, pickup time, etc."
                              maxLength={500}
                              disabled={isSaving}
                              style={styles.reviewInput}
                            />
                          </div>
                        </div>

                        <div style={styles.reviewActions}>
                          <button
                            type="button"
                            onClick={() => handleStatusSave(req)}
                            disabled={isSaving}
                            style={styles.saveBtn}
                          >
                            {isSaving ? "Saving..." : "Save Decision"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p style={styles.mutedText}>
                        This request was cancelled by the student and cannot be
                        modified.
                      </p>
                    )}
                  </div>
                )}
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
      '"Segoe UI", "Inter", system-ui, -apple-system, sans-serif',
    color: "#1A3E6C",
  },
  hero: {
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    borderRadius: "18px",
    padding: "26px 30px",
    marginBottom: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
  },
  heroEyebrow: {
    display: "inline-block",
    color: "#C6D6EC",
    fontSize: "12px",
    fontWeight: "700",
    letterSpacing: "1px",
    textTransform: "uppercase",
    marginBottom: "6px",
  },
  heroTitle: {
    margin: "0 0 6px",
    fontSize: "29px",
    fontWeight: "800",
    color: "#ffffff",
  },
  heroSubtitle: {
    margin: 0,
    color: "#e2ecf7",
    fontSize: "14.5px",
    maxWidth: "600px",
  },
  refreshBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    border: "none",
    padding: "10px 16px",
    borderRadius: "10px",
    fontWeight: "700",
    cursor: "pointer",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: "12px",
    marginBottom: "18px",
  },
  statCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "14px 18px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  statLabel: {
    fontSize: "12.5px",
    fontWeight: "600",
    color: "#64748b",
  },
  statVal: {
    fontSize: "24px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  banner: {
    borderRadius: "12px",
    padding: "12px 16px",
    marginBottom: "16px",
    fontWeight: "600",
    fontSize: "14px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bannerSuccess: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #6ee7b7",
    color: "#065f46",
  },
  bannerError: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
  },
  bannerClose: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
  },
  toolbar: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "16px",
    marginBottom: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  searchWrap: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  searchIcon: {
    position: "absolute",
    left: "12px",
    color: "#3D6DA3",
  },
  searchInput: {
    width: "100%",
    padding: "10px 36px 10px 38px",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "14px",
    boxSizing: "border-box",
  },
  clearSearchBtn: {
    position: "absolute",
    right: "10px",
    border: "none",
    background: "transparent",
    color: "#64748b",
    cursor: "pointer",
  },
  filterPills: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  filterPill: {
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "12.5px",
    fontWeight: "700",
    cursor: "pointer",
  },
  filterPillActive: {
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    borderColor: "#1A3E6C",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "40px 20px",
    textAlign: "center",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "14px",
    padding: "18px",
    color: "#991b1b",
    fontWeight: "600",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "18px 20px",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "14px",
    flexWrap: "wrap",
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  cardTitle: {
    margin: 0,
    fontSize: "18px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  numberPill: {
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    color: "#1A3E6C",
    padding: "2px 8px",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: "700",
  },
  studentMeta: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    marginTop: "6px",
    fontSize: "13.5px",
    color: "#334155",
  },
  dateMeta: {
    marginTop: "4px",
    fontSize: "12.5px",
    color: "#64748b",
  },
  topRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  statusBadge: {
    padding: "4px 12px",
    borderRadius: "999px",
    border: "1px solid",
    fontSize: "12.5px",
    fontWeight: "700",
  },
  toggleBtn: {
    padding: "7px 13px",
    borderRadius: "8px",
    border: "1px solid #C6D6EC",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
  },
  expandedPanel: {
    marginTop: "14px",
    paddingTop: "14px",
    borderTop: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  subTitle: {
    margin: "0 0 8px",
    fontSize: "14.5px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  responsesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "10px",
  },
  responseBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "12px",
  },
  responseLabel: {
    fontSize: "12.5px",
    fontWeight: "700",
    color: "#3D6DA3",
    marginBottom: "4px",
  },
  responseVal: {
    fontSize: "14px",
    color: "#0f172a",
    whiteSpace: "pre-wrap",
  },
  previewImg: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "200px",
    objectFit: "contain",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    marginBottom: "6px",
  },
  openLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "12.5px",
    fontWeight: "700",
    color: "#1A3E6C",
    textDecoration: "none",
  },
  mutedText: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0,
  },
  receiptHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "8px",
  },
  receiptFeeTag: {
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    color: "#1A3E6C",
    padding: "3px 10px",
    borderRadius: "999px",
    fontSize: "12.5px",
    fontWeight: "800",
  },
  receiptBox: {
    backgroundColor: "#f8fafc",
    border: "1.5px solid #3D6DA3",
    borderRadius: "10px",
    padding: "12px",
  },
  receiptWarningBox: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    borderRadius: "10px",
    padding: "11px 12px",
    fontSize: "13px",
    fontWeight: "600",
  },
  receiptMissingText: {
    color: "#b91c1c",
    fontSize: "13px",
    fontWeight: "600",
    margin: "0 0 8px",
  },
  reviewBox: {
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    borderRadius: "12px",
    padding: "14px",
  },
  reviewGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
  },
  reviewLabel: {
    display: "block",
    fontSize: "12.5px",
    fontWeight: "700",
    color: "#1A3E6C",
    marginBottom: "4px",
  },
  reviewInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 11px",
    borderRadius: "8px",
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    fontSize: "13.5px",
  },
  reviewActions: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "12px",
  },
  saveBtn: {
    padding: "9px 18px",
    borderRadius: "9px",
    border: "none",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    fontWeight: "700",
    fontSize: "13.5px",
    cursor: "pointer",
  },
};
