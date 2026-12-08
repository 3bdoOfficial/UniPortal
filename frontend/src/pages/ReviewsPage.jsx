import { useState, useEffect } from "react";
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
    gap: "10px",
    background: `linear-gradient(90deg, ${CREAM}, #ffffff)`,
    color: NAVY,
    fontWeight: "700",
    fontSize: "1.1rem",
    padding: "16px 22px",
    borderBottom: `1px solid ${BEIGE}`,
  },
  badge: {
    marginLeft: "auto",
    backgroundColor: NAVY,
    color: "#ffffff",
    fontSize: "0.8rem",
    fontWeight: "600",
    padding: "3px 12px",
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
  label: { display: "block", fontWeight: "700", color: NAVY, marginBottom: "8px" },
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
    <span style={{ fontSize: "1.3rem", letterSpacing: "1px" }}>
      <span style={{ color: GOLD }}>{"★".repeat(value)}</span>
      <span style={{ color: "#D0D5DD" }}>{"★".repeat(5 - value)}</span>
    </span>
  );
}


const getErrorMessage = (err, fallback) =>
  err.response?.data?.message || fallback;

export default function ReviewsPage() {
  
  const { user } = useAuth();

 
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(""); 
  const [saving, setSaving] = useState(false); 
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [hoverId, setHoverId] = useState(null);

  
  useEffect(() => {
    const loadReviews = async () => {
      try {
        const data = await reviewService.getReviews();
        setReviews(data.reviews);
      } catch (err) {
        setLoadError(getErrorMessage(err, "Could not load reviews. Is the server running?"));
      } finally {
        setLoading(false);
      }
    };
    loadReviews();
  }, []);
  
  const isMine = (review) => String(review.userId) === String(user?.id);

  const resetForm = () => {
    setRating(0);
    setComment("");
    setError("");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    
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
      const body = { rating, comment: comment.trim() };

      if (editingId !== null) {
        const data = await reviewService.updateReview(editingId, body);
        setReviews(reviews.map((r) => (r.id === editingId ? data.review : r)));
      } else {
       
        const data = await reviewService.createReview(body);
        setReviews([...reviews, data.review]);
      }
      resetForm();
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  
  const handleEdit = (review) => {
    setEditingId(review.id);
    setRating(review.rating);
    setComment(review.comment);
    setError("");
  };

  
  const handleDelete = async (id) => {
    try {
      await reviewService.deleteReview(id);
      setReviews(reviews.filter((r) => r.id !== id));
      if (editingId === id) resetForm();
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
      <h1 style={styles.heading}>Reviews</h1>
      <div style={styles.accent} />
      <p style={styles.sub}>Share your opinion!</p>

      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <span>⭐</span>
          <span>Reviews Section</span>
          <span style={styles.badge}>{reviews.length} total</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Reviewer</th>
                <th style={styles.th}>Rating</th>
                <th style={styles.th}>Comment</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td style={{ ...styles.td, textAlign: "center" }} colSpan={6}>
                    Loading reviews...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td
                    style={{ ...styles.td, textAlign: "center", color: "#B42318" }}
                    colSpan={6}
                  >
                    {loadError}
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td style={{ ...styles.td, textAlign: "center" }} colSpan={6}>
                    No reviews yet. Be the first!
                  </td>
                </tr>
              ) : (
                reviews.map((r, index) => (
                  <tr
                    key={r.id}
                    onMouseEnter={() => setHoverId(r.id)}
                    onMouseLeave={() => setHoverId(null)}
                    style={{ backgroundColor: rowBackground(r.id, index) }}
                  >
                    <td style={styles.td}>{index + 1}</td>
                    <td style={{ ...styles.td, fontWeight: "600", color: NAVY }}>
                      {r.reviewerName}
                    </td>
                    <td style={styles.td}>
                      <Stars value={r.rating} />
                    </td>
                    <td style={styles.td}>{r.comment}</td>
                    <td style={{ ...styles.td, color: "#667085" }}>{new Date(r.createdAt).toLocaleDateString("en-CA")}</td>
                    <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                      {isMine(r) && (
                        <>
                          <button
                            style={styles.editBtn}
                            onClick={() => handleEdit(r)}
                          >
                            Edit
                          </button>
                          <button
                            style={styles.deleteBtn}
                            onClick={() => handleDelete(r.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <span>{editingId !== null ? "Edit Review" : "Submit a Review"}</span>
        </div>
        <form style={styles.cardBody} onSubmit={handleSubmit}>
          <span style={styles.label}>Rating</span>
          <div style={{ marginBottom: "20px" }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"

                onClick={() => setRating(n)}
                aria-label={`${n} stars`}
                style={{ ...styles.star, color: n <= rating ? GOLD : "#D0D5DD" }}
              >
                ★
              </button>
            ))}
          </div>

          <label style={styles.label} htmlFor="review-comment">
            Comment
          </label>
          <textarea
            id="review-comment"
            style={styles.textarea}
            placeholder="Write your review here..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          <div style={{ marginTop: "20px" }}>
            <button type="submit" style={styles.submit} disabled={saving}>
              {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Submit"}
            </button>
            {editingId !== null && (
              <button type="button" style={styles.cancel} onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>

          {error && <div style={styles.error}>{error}</div>}
        </form>
      </div>

      <div style={styles.footer}>Thanks for your feedback! ❤️</div>
    </section>
  );
}