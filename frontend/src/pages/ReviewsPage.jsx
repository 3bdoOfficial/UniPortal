import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { reviewService } from "../services/reviewService";

const NAVY = "#203B5B";
const BEIGE = "#D6C3A5";
const CREAM = "#F8F3EA";
const TEXT = "#344054";
const GOLD = "#F5B301";
const FONT =
  "'Segoe UI', 'Inter', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";

const styles = {
  page: { color: TEXT, fontFamily: FONT, lineHeight: 1.5 },
  heading: {
    color: NAVY,
    margin: 0,
    fontSize: "2.4rem",
    fontWeight: "800",
    letterSpacing: "-0.5px",
  },
  accent: {
    width: "56px",
    height: "4px",
    borderRadius: "999px",
    backgroundColor: BEIGE,
    margin: "10px 0 12px",
  },
  sub: { margin: "0 0 28px", color: "#667085", fontSize: "1.05rem" },
  card: {
    backgroundColor: "#ffffff",
    border: `1px solid ${BEIGE}`,
    borderRadius: "18px",
    marginBottom: "26px",
    overflow: "hidden",
    boxShadow: "0 8px 24px rgba(32, 59, 91, 0.10)",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    background: `linear-gradient(90deg, ${CREAM}, #ffffff)`,
    color: NAVY,
    fontWeight: "700",
    fontSize: "1.1rem",
    padding: "16px 22px",
    borderBottom: `1px solid ${BEIGE}`,
  },
  headerRight: {
    marginLeft: "auto",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  filterSelect: {
    padding: "6px 12px",
    borderRadius: "999px",
    border: `1px solid ${BEIGE}`,
    backgroundColor: "#ffffff",
    color: NAVY,
    fontSize: "0.85rem",
    fontWeight: "600",
    cursor: "pointer",
  },
  badge: {
    backgroundColor: NAVY,
    color: "#ffffff",
    fontSize: "0.8rem",
    fontWeight: "600",
    padding: "4px 12px",
    borderRadius: "999px",
  },
  avgBadge: {
    backgroundColor: "#FFF8E1",
    color: "#92400E",
    border: "1px solid #FDE68A",
    fontSize: "0.82rem",
    fontWeight: "700",
    padding: "4px 12px",
    borderRadius: "999px",
  },
  cardBody: { padding: "22px" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" },
  th: {
    textAlign: "left",
    padding: "14px 18px",
    color: NAVY,
    fontSize: "0.8rem",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
    borderBottom: `2px solid ${BEIGE}`,
  },
  td: { padding: "14px 18px", borderBottom: `1px solid ${CREAM}` },
  serviceLink: {
    color: NAVY,
    fontWeight: "700",
    textDecoration: "none",
  },
  reqPill: {
    display: "inline-block",
    marginTop: "4px",
    backgroundColor: CREAM,
    color: NAVY,
    border: `1px solid ${BEIGE}`,
    borderRadius: "6px",
    padding: "1px 7px",
    fontSize: "0.75rem",
    fontWeight: "700",
  },
  label: { display: "block", fontWeight: "700", color: NAVY, marginBottom: "8px" },
  select: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    border: `1.5px solid ${BEIGE}`,
    backgroundColor: "#FFFDF9",
    color: NAVY,
    fontFamily: FONT,
    fontSize: "0.96rem",
    fontWeight: "600",
    marginBottom: "18px",
    boxSizing: "border-box",
  },
  lockedBox: {
    padding: "11px 14px",
    borderRadius: "12px",
    border: `1px solid ${BEIGE}`,
    backgroundColor: CREAM,
    color: NAVY,
    fontWeight: "700",
    marginBottom: "18px",
  },
  star: {
    fontSize: "2.5rem",
    lineHeight: 1,
    cursor: "pointer",
    background: "none",
    border: "none",
    padding: "0 3px",
    transition: "transform 0.15s",
  },
  textarea: {
    width: "100%",
    minHeight: "100px",
    padding: "14px",
    borderRadius: "12px",
    border: `1.5px solid ${BEIGE}`,
    backgroundColor: "#FFFDF9",
    color: TEXT,
    fontFamily: FONT,
    fontSize: "1rem",
    boxSizing: "border-box",
    outline: "none",
    resize: "vertical",
  },
  submit: {
    padding: "12px 30px",
    backgroundColor: NAVY,
    color: "#ffffff",
    border: "none",
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "1rem",
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(32, 59, 91, 0.30)",
  },
  cancel: {
    padding: "12px 28px",
    backgroundColor: "#ffffff",
    color: NAVY,
    border: `1.5px solid ${NAVY}`,
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "1rem",
    cursor: "pointer",
    marginLeft: "12px",
  },
  editBtn: {
    padding: "7px 18px",
    backgroundColor: NAVY,
    color: "#ffffff",
    border: "none",
    borderRadius: "999px",
    fontWeight: "600",
    cursor: "pointer",
    marginRight: "8px",
  },
  deleteBtn: {
    padding: "7px 18px",
    backgroundColor: "#FEE4E2",
    color: "#B42318",
    border: "1px solid #FDA29B",
    borderRadius: "999px",
    fontWeight: "600",
    cursor: "pointer",
  },
  infoBox: {
    backgroundColor: CREAM,
    border: `1px solid ${BEIGE}`,
    borderRadius: "12px",
    padding: "16px 18px",
    color: NAVY,
    fontWeight: "600",
  },
  infoLink: {
    color: NAVY,
    fontWeight: "800",
    textDecoration: "underline",
  },
  error: {
    backgroundColor: "#FEF3F2",
    color: "#B42318",
    border: "1px solid #FDA29B",
    borderLeft: "5px solid #D92D20",
    borderRadius: "12px",
    padding: "12px 16px",
    marginTop: "18px",
    fontWeight: "600",
  },
  success: {
    backgroundColor: "#ECFDF5",
    color: "#065F46",
    border: "1px solid #6EE7B7",
    borderRadius: "12px",
    padding: "12px 16px",
    marginTop: "18px",
    fontWeight: "600",
  },
  footer: {
    backgroundColor: NAVY,
    color: CREAM,
    borderRadius: "18px",
    textAlign: "center",
    padding: "16px",
    fontWeight: "600",
    boxShadow: "0 8px 24px rgba(32, 59, 91, 0.18)",
  },
};

function Stars({ value }) {
  return (
    <span style={{ fontSize: "1.25rem", letterSpacing: "1px" }}>
      <span style={{ color: GOLD }}>{"★".repeat(value)}</span>
      <span style={{ color: "#D0D5DD" }}>{"★".repeat(5 - value)}</span>
    </span>
  );
}

const getErrorMessage = (err, fallback) =>
  err.response?.data?.message || fallback;

export default function ReviewsPage() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedRequestId = searchParams.get("requestId") || "";

  const isStudent = user?.role === "student";

  const [reviews, setReviews] = useState([]);
  const [eligibleRequests, setEligibleRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eligibleLoading, setEligibleLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const [selectedRequestId, setSelectedRequestId] = useState(
    preselectedRequestId,
  );
  const [serviceFilter, setServiceFilter] = useState("All");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [editingReview, setEditingReview] = useState(null);
  const [hoverId, setHoverId] = useState(null);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    const loadAll = async () => {
      try {
        const data = await reviewService.getReviews();
        if (!cancelled) {
          setReviews(Array.isArray(data?.reviews) ? data.reviews : []);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            getErrorMessage(err, "Could not load reviews. Is the server running?"),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (isStudent) {
        setEligibleLoading(true);
        try {
          const res = await reviewService.getEligibleRequests();
          const list = Array.isArray(res?.data) ? res.data : [];
          if (!cancelled) {
            setEligibleRequests(list);
            if (
              preselectedRequestId &&
              list.some((item) => item._id === preselectedRequestId)
            ) {
              setSelectedRequestId(preselectedRequestId);
            } else if (list.length > 0) {
              setSelectedRequestId((prev) =>
                list.some((item) => item._id === prev) ? prev : list[0]._id,
              );
            } else {
              setSelectedRequestId("");
            }
          }
        } catch {
          // Leave eligible list empty if request fails
        } finally {
          if (!cancelled) setEligibleLoading(false);
        }
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isStudent, preselectedRequestId]);

  const serviceOptions = useMemo(() => {
    const names = Array.from(
      new Set(reviews.map((r) => r.serviceName).filter(Boolean)),
    );
    return ["All", ...names];
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    if (serviceFilter === "All") return reviews;
    return reviews.filter((r) => r.serviceName === serviceFilter);
  }, [reviews, serviceFilter]);

  const avgRating = useMemo(() => {
    if (visibleReviews.length === 0) return 0;
    const sum = visibleReviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / visibleReviews.length).toFixed(1);
  }, [visibleReviews]);

  const isMine = (review) =>
    isStudent && String(review.userId) === String(user?.id);

  const resetForm = (nextEligibleList = eligibleRequests) => {
    setRating(0);
    setComment("");
    setError("");
    setEditingReview(null);
    setSelectedRequestId(nextEligibleList[0]?._id || "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg("");

    if (!editingReview && !selectedRequestId) {
      setError("Please select an Approved or Completed service request to review.");
      return;
    }
    if (rating < 1 || rating > 5) {
      setError("Please select a rating between 1 and 5.");
      return;
    }
    if (comment.trim() === "") {
      setError("Please write a comment before submitting.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (editingReview) {
        const data = await reviewService.updateReview(editingReview.id, {
          rating,
          comment: comment.trim(),
        });
        setReviews((prev) =>
          prev.map((r) => (r.id === editingReview.id ? data.review : r)),
        );
        setSuccessMsg("Review updated successfully.");
        resetForm();
      } else {
        const data = await reviewService.createReview({
          serviceRequestId: selectedRequestId,
          rating,
          comment: comment.trim(),
        });
        const remainingEligible = eligibleRequests.filter(
          (reqItem) => reqItem._id !== selectedRequestId,
        );
        setReviews((prev) => [data.review, ...prev]);
        setEligibleRequests(remainingEligible);
        setSuccessMsg("Your service review has been submitted!");
        resetForm(remainingEligible);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (review) => {
    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment);
    setError("");
    setSuccessMsg("");
  };

  const handleDelete = async (id) => {
    setError("");
    setSuccessMsg("");
    try {
      await reviewService.deleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      if (editingReview?.id === id) {
        resetForm();
      }
      if (isStudent) {
        const res = await reviewService.getEligibleRequests();
        const list = Array.isArray(res?.data) ? res.data : [];
        setEligibleRequests(list);
        if (!selectedRequestId && list[0]?._id) {
          setSelectedRequestId(list[0]._id);
        }
      }
      setSuccessMsg("Review deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the review."));
    }
  };

  const rowBackground = (id, index) => {
    if (id === hoverId) return "#EFE5D3";
    return index % 2 === 0 ? "#ffffff" : "#FCFAF5";
  };

  return (
    <section style={styles.page}>
      <h1 style={styles.heading}>Service Reviews</h1>
      <div style={styles.accent} />
      <p style={styles.sub}>
        Verified feedback from students who completed or received approval on
        university service requests.
      </p>

      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <span>⭐</span>
          <span>Verified Service Reviews</span>

          <div style={styles.headerRight}>
            {serviceOptions.length > 1 && (
              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                aria-label="Filter reviews by service"
                style={styles.filterSelect}
              >
                {serviceOptions.map((srvName) => (
                  <option key={srvName} value={srvName}>
                    {srvName === "All" ? "All Services" : srvName}
                  </option>
                ))}
              </select>
            )}

            {visibleReviews.length > 0 && (
              <span style={styles.avgBadge}>
                ★ {avgRating} / 5
              </span>
            )}

            <span style={styles.badge}>{visibleReviews.length} total</span>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Service &amp; Request</th>
                <th style={styles.th}>Reviewer</th>
                <th style={styles.th}>Rating</th>
                <th style={styles.th}>Comment</th>
                <th style={styles.th}>Date</th>
                {isStudent && <th style={styles.th}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    style={{ ...styles.td, textAlign: "center" }}
                    colSpan={isStudent ? 7 : 6}
                  >
                    Loading reviews...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td
                    style={{ ...styles.td, textAlign: "center", color: "#B42318" }}
                    colSpan={isStudent ? 7 : 6}
                  >
                    {loadError}
                  </td>
                </tr>
              ) : visibleReviews.length === 0 ? (
                <tr>
                  <td
                    style={{ ...styles.td, textAlign: "center" }}
                    colSpan={isStudent ? 7 : 6}
                  >
                    No verified service reviews yet.
                  </td>
                </tr>
              ) : (
                visibleReviews.map((r, index) => (
                  <tr
                    key={r.id}
                    onMouseEnter={() => setHoverId(r.id)}
                    onMouseLeave={() => setHoverId(null)}
                    style={{ backgroundColor: rowBackground(r.id, index) }}
                  >
                    <td style={styles.td}>{index + 1}</td>
                    <td style={styles.td}>
                      <div>
                        {r.serviceId ? (
                          <Link
                            to={`/services/${r.serviceId}`}
                            style={styles.serviceLink}
                          >
                            {r.serviceName}
                          </Link>
                        ) : (
                          <span style={{ fontWeight: "700", color: NAVY }}>
                            {r.serviceName}
                          </span>
                        )}
                      </div>
                      {r.requestNumber && (
                        <span style={styles.reqPill}>#{r.requestNumber}</span>
                      )}
                    </td>
                    <td style={{ ...styles.td, fontWeight: "600", color: NAVY }}>
                      {r.reviewerName}
                    </td>
                    <td style={styles.td}>
                      <Stars value={r.rating} />
                    </td>
                    <td style={styles.td}>{r.comment}</td>
                    <td style={{ ...styles.td, color: "#667085", whiteSpace: "nowrap" }}>
                      {new Date(r.createdAt).toLocaleDateString("en-CA")}
                    </td>
                    {isStudent && (
                      <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                        {isMine(r) && (
                          <>
                            <button
                              type="button"
                              style={styles.editBtn}
                              onClick={() => handleEdit(r)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              style={styles.deleteBtn}
                              onClick={() => handleDelete(r.id)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Submission Card */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <span>
            {editingReview
              ? "Edit Your Service Review"
              : "Review a Completed or Approved Service"}
          </span>
        </div>

        <div style={styles.cardBody}>
          {!user ? (
            <div style={styles.infoBox}>
              Only students with an <strong>Approved</strong> or{" "}
              <strong>Completed</strong> service request can leave a review.{" "}
              <Link to="/login" style={styles.infoLink}>
                Log in as Student →
              </Link>
            </div>
          ) : !isStudent ? (
            <div style={styles.infoBox}>
              Reviews can only be submitted by students for their Approved or
              Completed service requests.
            </div>
          ) : eligibleLoading ? (
            <p style={{ margin: 0, color: "#667085" }}>
              Checking your eligible service requests...
            </p>
          ) : !editingReview && eligibleRequests.length === 0 ? (
            <div style={styles.infoBox}>
              You currently have no unreviewed <strong>Approved</strong> or{" "}
              <strong>Completed</strong> service requests. Once Staff approves
              or completes one of your requests, you can rate that service here.{" "}
              <div style={{ marginTop: "10px", display: "flex", gap: "14px" }}>
                <Link to="/requests" style={styles.infoLink}>
                  View My Requests →
                </Link>
                <Link to="/services" style={styles.infoLink}>
                  Explore Services →
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label style={styles.label} htmlFor="review-request-select">
                Service Request
              </label>

              {editingReview ? (
                <div style={styles.lockedBox}>
                  {editingReview.serviceName}
                  {editingReview.requestNumber
                    ? ` — #${editingReview.requestNumber}`
                    : ""}
                </div>
              ) : (
                <select
                  id="review-request-select"
                  value={selectedRequestId}
                  onChange={(e) => setSelectedRequestId(e.target.value)}
                  style={styles.select}
                >
                  {eligibleRequests.map((reqItem) => (
                    <option key={reqItem._id} value={reqItem._id}>
                      {reqItem.serviceName}
                      {reqItem.requestNumber ? ` — #${reqItem.requestNumber}` : ""}{" "}
                      ({reqItem.status})
                    </option>
                  ))}
                </select>
              )}

              <span style={styles.label}>Rating</span>
              <div style={{ marginBottom: "20px" }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                    style={{
                      ...styles.star,
                      color: n <= rating ? GOLD : "#D0D5DD",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label style={styles.label} htmlFor="review-comment">
                Your Experience
              </label>
              <textarea
                id="review-comment"
                style={styles.textarea}
                placeholder="Share your impression about how this service was handled..."
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              <div style={{ marginTop: "20px" }}>
                <button type="submit" style={styles.submit} disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingReview
                      ? "Save Changes"
                      : "Submit Review"}
                </button>
                {editingReview && (
                  <button
                    type="button"
                    style={styles.cancel}
                    onClick={() => resetForm()}
                  >
                    Cancel
                  </button>
                )}
              </div>

              {error && <div style={styles.error}>{error}</div>}
              {successMsg && <div style={styles.success}>{successMsg}</div>}
            </form>
          )}

          {(user && isStudent && eligibleRequests.length === 0 && !editingReview) && (
            <>
              {error && <div style={styles.error}>{error}</div>}
              {successMsg && <div style={styles.success}>{successMsg}</div>}
            </>
          )}
        </div>
      </div>

      <div style={styles.footer}>
        Verified student feedback helps improve university services!
      </div>
    </section>
  );
}
