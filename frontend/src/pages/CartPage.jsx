import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardEdit,
  Trash2,
} from "lucide-react";
import ServiceFormModal from "../components/ServiceFormModal";
import { useAuth } from "../context/AuthCtx";
import {
  getServiceCompletionStats,
  getServiceId,
  useCart,
} from "../context/CartCtx";
import { requestService } from "../services/requestService";
import { serviceCatalogService } from "../services/serviceCatalogService";

export default function CartPage() {
  const {
    cartItems,
    cartCount,
    totalFee,
    formDrafts,
    areAllCartFormsComplete,
    removeFromCart,
    clearCart,
    syncCartServices,
    getServiceDraft,
    updateServiceDraft,
  } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");
  const [activeModalServiceId, setActiveModalServiceId] = useState(null);
  const [activeServiceIds, setActiveServiceIds] = useState(null);
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // Refresh active service definitions from server so Cart always reflects latest formFields & fees
  useEffect(() => {
    if (cartCount === 0) return;
    let cancelled = false;
    const refreshServices = async () => {
      try {
        const res = await serviceCatalogService.getPublicServices();
        if (!cancelled && Array.isArray(res?.data)) {
          syncCartServices(res.data);
          setActiveServiceIds(new Set(res.data.map((srv) => getServiceId(srv))));
        }
      } catch {
        // Keep cached cart metadata if offline
      }
    };
    refreshServices();
    return () => {
      cancelled = true;
    };
  }, [cartCount, syncCartServices]);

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
    if (submitError) setSubmitError("");
  };

  const handleRemoveImage = () => {
    clearSelectedImage();
  };

  const isServiceUnavailable = (serviceId) =>
    activeServiceIds !== null &&
    /^[a-f\d]{24}$/i.test(String(serviceId || "")) &&
    !activeServiceIds.has(serviceId);

  const unavailableServices = cartItems.filter((srv) =>
    isServiceUnavailable(getServiceId(srv)),
  );
  const needsPaymentReceipt = totalFee > 0;
  const isReceiptMissing = needsPaymentReceipt && !selectedImage;
  const incompleteServices = cartItems.filter(
    (srv) => !getServiceCompletionStats(srv, getServiceDraft(getServiceId(srv))).isComplete,
  );
  const canSubmit =
    cartCount > 0 &&
    !submitting &&
    unavailableServices.length === 0 &&
    areAllCartFormsComplete &&
    !isReceiptMissing;

  const activeModalService = activeModalServiceId
    ? cartItems.find((item) => getServiceId(item) === activeModalServiceId) ||
      null
    : null;

  const handleSubmitOrder = async () => {
    if (cartCount === 0 || submitting) return;

    if (!user) {
      setSubmitError("Please log in first to submit your services request.");
      return;
    }

    if (user.role !== "student") {
      setSubmitError("Only student accounts can submit service requests.");
      return;
    }

    if (unavailableServices.length > 0) {
      const titles = unavailableServices
        .map((s) => s.title || "Service")
        .join(", ");
      setSubmitError(
        `The following service(s) are no longer available: ${titles}. Please remove them first.`,
      );
      return;
    }

    if (!areAllCartFormsComplete) {
      const titles = incompleteServices
        .map((s) => s.title || "Service")
        .join(", ");
      setSubmitError(
        `Please complete all required fields for: ${titles}.`,
      );
      return;
    }

    if (isReceiptMissing) {
      setSubmitError(
        "Please upload the payment receipt image before confirming submission.",
      );
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const response = await requestService.createRequest(
        cartItems,
        formDrafts,
        selectedImage,
      );
      const createdList = Array.isArray(response?.data) ? response.data : [];
      clearCart();
      clearSelectedImage();
      navigate("/requests", {
        state: {
          justSubmitted: true,
          submittedCount: response?.count || createdList.length,
          requestNumber: createdList[0]?.requestNumber || "",
          requestNumbers: createdList
            .map((r) => r.requestNumber)
            .filter(Boolean),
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
          Complete the required fields for each service and upload your payment
          receipt to send each request to Staff.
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
            <Link to="/services" style={styles.primaryBtn}>
              Explore Services
            </Link>

            {user?.role === "student" && (
              <Link to="/requests" style={styles.secondaryBtn}>
                View My Requests
              </Link>
            )}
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
              const stats = getServiceCompletionStats(
                service,
                getServiceDraft(id),
              );
              const unavailable = isServiceUnavailable(id);

              return (
                <article
                  key={id}
                  style={{
                    ...styles.serviceCard,
                    ...(unavailable ? { borderColor: "#fca5a5" } : {}),
                  }}
                >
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
                        <Trash2 size={17} aria-hidden="true" />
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

                  {unavailable && (
                    <div
                      style={{
                        backgroundColor: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#991b1b",
                        borderRadius: "8px",
                        padding: "0.55rem 0.85rem",
                        fontSize: "0.86rem",
                        fontWeight: "700",
                      }}
                    >
                      This service is currently unavailable (moved to Draft or
                      deleted). Please remove it before submitting.
                    </div>
                  )}

                  {/* Form Fields Status & Floating Modal Trigger */}
                  {stats.totalFields > 0 ? (
                    <div style={styles.formActionStrip}>
                      <div style={styles.formStatusMeta}>
                        {stats.isComplete ? (
                          <span style={styles.statusDone}>
                            <CheckCircle2 size={15} />
                            <span>
                              All required fields completed (
                              {stats.requiredCompleted}/{stats.requiredTotal})
                            </span>
                          </span>
                        ) : (
                          <span style={styles.statusPending}>
                            <AlertCircle size={15} />
                            <span>
                              {stats.requiredCompleted}/{stats.requiredTotal}{" "}
                              required fields completed
                            </span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveModalServiceId(id);
                          if (submitError) setSubmitError("");
                        }}
                        style={
                          stats.isComplete
                            ? styles.editFieldsBtn
                            : styles.fillFieldsBtn
                        }
                      >
                        <ClipboardEdit size={15} />
                        <span>
                          {stats.isComplete
                            ? "Review / Edit Fields"
                            : "Fill Required Fields"}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div style={styles.cardFooterStrip}>
                      No custom form fields required — will be sent as an
                      independent request
                    </div>
                  )}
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
                  border: isReceiptMissing
                    ? "1.5px solid #f59e0b"
                    : "1px solid #C6D6EC",
                  borderRadius: "14px",
                  padding: "1.2rem",
                }}
              >
                <h3 style={{ color: "#1A3E6C", marginTop: 0, marginBottom: "0.4rem" }}>
                  Payment Receipt{" "}
                  <span
                    style={{
                      fontSize: "0.82rem",
                      color: needsPaymentReceipt ? "#b45309" : "#64748b",
                      fontWeight: "700",
                    }}
                  >
                    {needsPaymentReceipt ? "(Required)" : "(Optional)"}
                  </span>
                </h3>

                <p style={{ color: "#3D6DA3", fontSize: "0.88rem", marginTop: 0 }}>
                  {needsPaymentReceipt
                    ? "Upload a clear image of your payment receipt (JPG, PNG, or WEBP, max 5 MB)."
                    : "All selected services are free. Uploading an image is optional."}
                </p>

                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Selected payment receipt preview"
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
                  {imagePreview ? "Change Receipt Image" : "Upload Receipt Image"}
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
                  <p style={{ color: "#dc2626", fontSize: "0.85rem", marginBottom: 0 }}>
                    {imageError}
                  </p>
                )}
              </div>

              <div style={styles.summaryHeadingRow}>
                <h2 style={styles.summaryTitle}>Checkout Summary</h2>
                <span style={styles.summaryItemsPill}>
                  {cartCount} {cartCount === 1 ? "request" : "requests"}
                </span>
              </div>

              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Requests to Submit</span>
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

              {/* Readiness checklist */}
              <div style={styles.checklistBox}>
                <div
                  style={{
                    ...styles.checkRow,
                    color: areAllCartFormsComplete ? "#065f46" : "#92400e",
                  }}
                >
                  <span>{areAllCartFormsComplete ? "✓" : "•"}</span>
                  <span>
                    {areAllCartFormsComplete
                      ? "All service required fields completed"
                      : `${incompleteServices.length} service(s) still missing required fields`}
                  </span>
                </div>
                {needsPaymentReceipt && (
                  <div
                    style={{
                      ...styles.checkRow,
                      color: selectedImage ? "#065f46" : "#92400e",
                    }}
                  >
                    <span>{selectedImage ? "✓" : "•"}</span>
                    <span>
                      {selectedImage
                        ? "Payment receipt image attached"
                        : "Payment receipt image required"}
                    </span>
                  </div>
                )}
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
                backgroundColor: canSubmit ? "#1A3E6C" : "#64748b",
                opacity: submitting ? 0.7 : 1,
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            >
              {submitting
                ? "Submitting Requests..."
                : cartCount > 1
                  ? `Confirm Payment & Submit (${cartCount} Requests)`
                  : "Confirm & Submit Request"}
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

      {activeModalService && (
        <ServiceFormModal
          service={activeModalService}
          initialValues={getServiceDraft(getServiceId(activeModalService))}
          onSave={(values) => {
            updateServiceDraft(getServiceId(activeModalService), values);
            setActiveModalServiceId(null);
            if (submitError) setSubmitError("");
          }}
          onClose={() => setActiveModalServiceId(null)}
        />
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
  formActionStrip: {
    marginTop: "0.2rem",
    padding: "0.75rem 0.95rem",
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "0.75rem",
    flexWrap: "wrap",
  },
  formStatusMeta: {
    display: "flex",
    alignItems: "center",
  },
  statusDone: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.4rem",
    color: "#047857",
    fontSize: "0.87rem",
    fontWeight: "700",
  },
  statusPending: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.4rem",
    color: "#b45309",
    fontSize: "0.87rem",
    fontWeight: "700",
  },
  fillFieldsBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.4rem",
    padding: "0.52rem 0.95rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "0.86rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  editFieldsBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.4rem",
    padding: "0.52rem 0.95rem",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    borderRadius: "8px",
    fontSize: "0.86rem",
    fontWeight: "700",
    cursor: "pointer",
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
    flex: "1 1 300px",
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
  checklistBox: {
    backgroundColor: "#F9F3EB",
    border: "1px solid #e2d5c1",
    borderRadius: "10px",
    padding: "0.7rem 0.85rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
  },
  checkRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.45rem",
    fontSize: "0.84rem",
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
    fontSize: "1.02rem",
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
