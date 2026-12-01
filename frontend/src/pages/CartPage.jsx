import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getServiceId, useCart } from "../context/CartCtx";
import { useAuth } from "../context/AuthCtx";
import { requestService } from "../services/requestService";

// Sample services used only for quick testing until the Services page is merged
const SAMPLE_SERVICES = [
  {
    id: "srv-enrollment-cert",
    title: "Enrollment Certificate",
    category: "Student Affairs",
    description: "Official proof of current enrollment stamped by the faculty.",
    processingTime: "2 business days",
    fee: 50,
  },
  {
    id: "srv-replacement-id",
    title: "Replacement Student ID Card",
    category: "ID Services",
    description: "Re-issue a lost or damaged university student ID card.",
    processingTime: "3 business days",
    fee: 100,
  },
  {
    id: "srv-official-transcript",
    title: "Official Academic Transcript",
    category: "Registrar",
    description: "Certified grade record for all completed semesters.",
    processingTime: "3-5 business days",
    fee: 75,
  },
];

export default function CartPage() {
  const { cartItems, cartCount, totalFee, addToCart, removeFromCart, clearCart } =
    useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const handleLoadSampleServices = () => {
    SAMPLE_SERVICES.forEach((srv) => addToCart(srv));
    if (submitError) setSubmitError("");
  };

  const clearSelectedImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setSelectedImage(null);
    setImagePreview("");
    setImageError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setImageError("Please select a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextPreview = URL.createObjectURL(file);
    previewUrlRef.current = nextPreview;

    setSelectedImage(file);
    setImagePreview(nextPreview);
    setImageError("");
  };

  const handleRemoveImage = () => {
    clearSelectedImage();
  };

  const handleSubmitOrder = async () => {
    if (cartCount === 0 || submitting) return;

    if (!user) {
      setSubmitError("Please log in first to submit your services request.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const response = await requestService.createRequest(
        cartItems,
        selectedImage,
      );
      clearCart();
      clearSelectedImage();
      navigate("/requests", {
        state: {
          justSubmitted: true,
          requestNumber: response?.data?.requestNumber,
        },
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to submit request. Make sure the backend server is running.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          Cart{" "}
          <span style={styles.titleCount}>
            ({cartCount} {cartCount === 1 ? "service" : "services"})
          </span>
        </h1>
        <p style={styles.subtitle}>
          Gather the university services you need before submitting one combined
          request.
        </p>
      </div>

      {cartCount === 0 ? (
        <div style={styles.emptyCard}>
          <div style={styles.emptyIcon} aria-hidden="true">
            🛒
          </div>
          <h2 style={styles.emptyTitle}>Your service cart is empty</h2>
          <p style={styles.emptyText}>
            Browse available university services and click{" "}
            <strong>Add to Cart</strong> on the services you want to request.
          </p>

          <div style={styles.emptyActions}>
            <Link to="/" style={styles.primaryBtn}>
              Back to Home
            </Link>

            {user && (
              <Link to="/requests" style={styles.secondaryBtn}>
                View My Requests
              </Link>
            )}

            <button
              type="button"
              onClick={handleLoadSampleServices}
              style={styles.secondaryBtn}
            >
              Load Sample Services (Demo)
            </button>
          </div>
        </div>
      ) : (
        <div style={styles.layout}>
          {/* Selected Services List */}
          <div style={styles.listColumn}>
            <div style={styles.listHeader}>
              <h2 style={styles.sectionTitle}>
                Selected Services ({cartCount})
              </h2>
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  clearSelectedImage();
                  setSubmitError("");
                }}
                style={styles.clearBtn}
              >
                Clear All
              </button>
            </div>

            {cartItems.map((service) => {
              const id = getServiceId(service);
              const title = service.title || service.name || "University Service";
              const fee = Number(service.fee ?? service.price) || 0;

              return (
                <article key={id} style={styles.serviceCard}>
                  <div style={styles.cardTopRow}>
                    <h3 style={styles.serviceTitle}>{title}</h3>

                    <div style={styles.cardTopRight}>
                      <span style={styles.serviceFee}>
                        {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeFromCart(id)}
                        aria-label={`Remove ${title}`}
                        title="Remove service"
                        style={styles.trashBtn}
                      >
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6" />
                          <path d="M14 11v6" />
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {service.processingTime && (
                    <div style={styles.processingPill}>
                      Ready in <strong>{service.processingTime}</strong>
                    </div>
                  )}

                  {service.description && (
                    <p style={styles.serviceDesc}>{service.description}</p>
                  )}

                  {service.category && (
                    <div style={styles.categoryBadge}>
                      <span>●</span>
                      <span>{service.category}</span>
                    </div>
                  )}

                  <div style={styles.cardFooterStrip}>
                    Included in one combined student service request
                  </div>
                </article>
              );
            })}
          </div>

          {/* Cart Summary Column */}
          <aside style={styles.summaryColumn}>
            <div style={styles.summaryCard}>

<div
  style={{
    backgroundColor: "#FFFFFF",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "1.2rem",
  }}
>
  <h3 style={{ color: "#1A3E6C", marginTop: 0 }}>
    Attach an Image (Optional)
  </h3>

  <p style={{ color: "#3D6DA3", fontSize: "0.9rem" }}>
    Upload an image related to your service request.
    Maximum size: 5 MB.
  </p>

  {imagePreview && (
    <img
      src={imagePreview}
      alt="Selected image preview"
      style={{
        width: "100%",
        maxHeight: "220px",
        objectFit: "contain",
        borderRadius: "10px",
        marginBottom: "1rem",
      }}
    />
  )}

  <label
    htmlFor="request-image"
    style={{
      display: "block",
      textAlign: "center",
      padding: "0.75rem",
      backgroundColor: "#F9F3EB",
      color: "#1A3E6C",
      border: "1px solid #C6D6EC",
      borderRadius: "9px",
      cursor: "pointer",
      fontWeight: "700",
    }}
  >
    {imagePreview ? "Change Image" : "Choose Image"}
  </label>

  <input
    ref={fileInputRef}
    id="request-image"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleImageChange}
    style={{ display: "none" }}
  />

  {imagePreview && (
    <button
      type="button"
      onClick={handleRemoveImage}
      style={{
        width: "100%",
        marginTop: "0.7rem",
        padding: "0.65rem",
        backgroundColor: "#FFFFFF",
        color: "#dc2626",
        border: "1px solid #fecaca",
        borderRadius: "9px",
        cursor: "pointer",
        fontWeight: "600",
      }}
    >
      Remove Image
    </button>
  )}

  {imageError && (
    <p style={{ color: "#dc2626", fontSize: "0.85rem" }}>
      {imageError}
    </p>
  )}
</div>

              <div style={styles.summaryHeadingRow}>
                <h2 style={styles.summaryTitle}>Request Summary</h2>
                <span style={styles.summaryItemsPill}>
                  {cartCount} {cartCount === 1 ? "item" : "items"}
                </span>
              </div>

              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Selected Services</span>
                <span style={styles.summaryValue}>{cartCount}</span>
              </div>

              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Service Fees</span>
                <span
                  style={{
                    ...styles.summaryValue,
                    color: totalFee === 0 ? "#047857" : "#1A3E6C",
                  }}
                >
                  {totalFee > 0 ? `EGP ${totalFee.toFixed(2)}` : "FREE"}
                </span>
              </div>

              <hr style={styles.divider} />

              <div style={styles.totalRow}>
                <span style={styles.totalLabel}>Total</span>
                <span style={styles.totalValue}>
                  {totalFee > 0 ? `EGP ${totalFee.toFixed(2)}` : "FREE"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmitOrder}
              disabled={submitting}
              style={{
                ...styles.submitBtn,
                opacity: submitting ? 0.7 : 1,
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>

            {submitError && (
              <div style={styles.errorBox}>
                <span>{submitError}</span>
                {!user && (
                  <div style={{ marginTop: "0.45rem" }}>
                    <Link to="/login" style={styles.errorLink}>
                      Go to Login →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </aside>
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
    marginBottom: "1.75rem",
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
  emptyCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "3rem 1.75rem",
    textAlign: "center",
  },
  emptyIcon: {
    fontSize: "2.75rem",
    marginBottom: "0.6rem",
  },
  emptyTitle: {
    margin: "0 0 0.5rem",
    color: "#1A3E6C",
    fontSize: "1.35rem",
    fontWeight: "800",
  },
  emptyText: {
    margin: "0 auto 1.6rem",
    maxWidth: "480px",
    color: "#475569",
    fontSize: "1rem",
    lineHeight: 1.55,
  },
  emptyActions: {
    display: "flex",
    justifyContent: "center",
    gap: "0.85rem",
    flexWrap: "wrap",
  },
  primaryBtn: {
    padding: "0.75rem 1.4rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    textDecoration: "none",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "0.95rem",
  },
  secondaryBtn: {
    padding: "0.75rem 1.4rem",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "0.95rem",
    textDecoration: "none",
    cursor: "pointer",
  },
  layout: {
    display: "flex",
    flexWrap: "wrap",
    gap: "1.5rem",
    alignItems: "flex-start",
  },
  listColumn: {
    flex: "1.7 1 430px",
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
  },
  listHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "1.15rem",
    fontWeight: "700",
    color: "#1A3E6C",
  },
  clearBtn: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    color: "#475569",
    padding: "0.4rem 0.85rem",
    borderRadius: "8px",
    fontSize: "0.875rem",
    fontWeight: "600",
    cursor: "pointer",
  },
  serviceCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "1.4rem 1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  cardTopRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem",
  },
  serviceTitle: {
    margin: 0,
    fontSize: "1.18rem",
    fontWeight: "700",
    lineHeight: 1.35,
    color: "#1A3E6C",
  },
  cardTopRight: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    flexShrink: 0,
  },
  serviceFee: {
    fontSize: "1.12rem",
    fontWeight: "800",
    color: "#1A3E6C",
    whiteSpace: "nowrap",
  },
  trashBtn: {
    width: "38px",
    height: "38px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
    color: "#dc2626",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    cursor: "pointer",
  },
  processingPill: {
    alignSelf: "flex-start",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    padding: "0.3rem 0.7rem",
    borderRadius: "6px",
    fontSize: "0.875rem",
  },
  serviceDesc: {
    margin: 0,
    color: "#475569",
    fontSize: "0.95rem",
    lineHeight: 1.5,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.4rem",
    backgroundColor: "#f1f5f9",
    color: "#3D6DA3",
    padding: "0.28rem 0.7rem",
    borderRadius: "6px",
    fontSize: "0.85rem",
    fontWeight: "600",
  },
  cardFooterStrip: {
    marginTop: "0.15rem",
    padding: "0.6rem 0.9rem",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "0.875rem",
    color: "#334155",
    fontWeight: "500",
  },
  summaryColumn: {
    flex: "1 1 280px",
    display: "flex",
    flexDirection: "column",
    gap: "0.9rem",
  },
  summaryCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.95rem",
  },
  summaryHeadingRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.65rem",
  },
  summaryTitle: {
    margin: 0,
    fontSize: "1.2rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  summaryItemsPill: {
    backgroundColor: "#f1f5f9",
    color: "#475569",
    padding: "0.22rem 0.65rem",
    borderRadius: "999px",
    fontSize: "0.82rem",
    fontWeight: "600",
  },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: "0.98rem",
  },
  summaryLabel: {
    color: "#475569",
    fontWeight: "500",
  },
  summaryValue: {
    color: "#1A3E6C",
    fontWeight: "700",
  },
  divider: {
    border: "none",
    borderTop: "1px dashed #cbd5e1",
    margin: "0.15rem 0",
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: "1.2rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  totalValue: {
    fontSize: "1.25rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  submitBtn: {
    width: "100%",
    padding: "0.95rem 1.25rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    border: "none",
    borderRadius: "12px",
    fontSize: "1.05rem",
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "10px",
    padding: "0.85rem 1rem",
    color: "#991b1b",
    fontSize: "0.9rem",
    fontWeight: "500",
  },
  errorLink: {
    color: "#1A3E6C",
    fontWeight: "700",
    textDecoration: "none",
  },
};
