import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlignLeft,
  ArrowLeft,
  Building2,
  Clock,
  FileUp,
  ListChecks,
  Loader2,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Type,
} from "lucide-react";
import AddToCartButton from "../components/AddToCartButton";
import { useAuth } from "../context/AuthCtx";
import { getServiceId, useCart } from "../context/CartCtx";
import { reviewService } from "../services/reviewService";
import { serviceCatalogService } from "../services/serviceCatalogService";

const FIELD_TYPE_LABELS = {
  text: { label: "Text Input", icon: Type },
  textarea: { label: "Long Text", icon: AlignLeft },
  file: { label: "Image Upload", icon: FileUp },
  select: { label: "Selection Choice", icon: ListChecks },
};

export default function ServiceDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { isInCart } = useCart();

  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [eligibleRequest, setEligibleRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDetails = async () => {
      try {
        const srvRes = await serviceCatalogService.getPublicServiceById(id);
        if (cancelled) return;
        const loadedService = srvRes?.data || null;
        setService(loadedService);

        if (loadedService) {
          const revRes = await reviewService
            .getReviews({ serviceId: id })
            .catch(() => null);
          if (!cancelled && revRes) {
            setReviews(Array.isArray(revRes.reviews) ? revRes.reviews : []);
            setAverageRating(Number(revRes.averageRating) || 0);
          }

          if (user?.role === "student") {
            const eligRes = await reviewService
              .getEligibleRequests()
              .catch(() => null);
            if (!cancelled && Array.isArray(eligRes?.data)) {
              const match = eligRes.data.find(
                (reqItem) => String(reqItem.serviceId) === String(id),
              );
              setEligibleRequest(match || null);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Could not load service details.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [id, user?.role]);

  if (loading) {
    return (
      <div style={styles.stateCard}>
        <Loader2
          size={28}
          style={{ animation: "services-spin 0.9s linear infinite" }}
        />
        <p style={{ margin: "0.75rem 0 0" }}>Loading service details...</p>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div style={styles.errorCard}>
        <h2 style={{ marginTop: 0 }}>Service Unavailable</h2>
        <p>{error || "The requested service could not be found."}</p>
        <Link to="/services" style={styles.backLink}>
          ← Back to Services
        </Link>
      </div>
    );
  }

  const serviceId = getServiceId(service);
  const fee = Number(service.fee) || 0;
  const fields = Array.isArray(service.formFields) ? service.formFields : [];
  const isStaff = user?.role === "staff";
  const inCart = isInCart(serviceId);

  return (
    <section style={styles.page}>
      <Link to="/services" style={styles.backLink}>
        <ArrowLeft size={16} />
        <span>Back to Services</span>
      </Link>

      <article style={styles.card}>
        <div style={styles.heroTop}>
          <div style={styles.badgesRow}>
            <span style={styles.categoryBadge}>
              <Tag size={13} />
              {service.category}
            </span>

            {service.popular && (
              <span style={styles.popularBadge}>
                <Sparkles size={13} />
                Popular
              </span>
            )}

            <span style={styles.ratingBadge}>
              <Star size={13} fill="#F5B301" color="#F5B301" />
              {reviews.length > 0
                ? `${averageRating} / 5 (${reviews.length} ${
                    reviews.length === 1 ? "review" : "reviews"
                  })`
                : "No reviews yet"}
            </span>
          </div>

          <span style={fee > 0 ? styles.feePaid : styles.feeFree}>
            {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
          </span>
        </div>

        <h1 style={styles.title}>{service.title}</h1>

        <div style={styles.metaRow}>
          {service.department && (
            <span style={styles.metaChip}>
              <Building2 size={15} />
              {service.department}
            </span>
          )}

          {service.processingTime && (
            <span style={styles.metaChip}>
              <Clock size={15} />
              Estimated processing: {service.processingTime}
            </span>
          )}
        </div>

        <p style={styles.description}>{service.description}</p>

        {Array.isArray(service.keywords) && service.keywords.length > 0 && (
          <div style={styles.keywordsWrap}>
            {service.keywords.map((kw) => (
              <span key={kw} style={styles.keywordChip}>
                #{kw}
              </span>
            ))}
          </div>
        )}

        <div style={styles.fieldsSection}>
          <div style={styles.fieldsHeader}>
            <h2 style={styles.fieldsTitle}>
              Required Information &amp; Attachments ({fields.length})
            </h2>
            <span style={styles.fieldsSubtitle}>
              Filled inside your Cart before checkout
            </span>
          </div>

          {fields.length === 0 ? (
            <p style={styles.noFieldsText}>
              No additional form fields are required for this service.
            </p>
          ) : (
            <div style={styles.fieldsList}>
              {fields.map((field, index) => {
                const meta = FIELD_TYPE_LABELS[field.type] || FIELD_TYPE_LABELS.text;
                const Icon = meta.icon;
                const imageFormats =
                  Array.isArray(field.acceptedFileTypes) &&
                  field.acceptedFileTypes.length > 0
                    ? field.acceptedFileTypes
                        .filter((e) => e.toLowerCase() !== "pdf")
                        .map((e) => e.toUpperCase())
                        .join(", ") || "JPG, PNG, WEBP"
                    : "JPG, PNG, WEBP";

                return (
                  <div key={field.fieldId || index} style={styles.fieldItem}>
                    <div style={styles.fieldTop}>
                      <span style={styles.fieldLabel}>
                        {index + 1}. {field.label}
                      </span>

                      <div style={styles.fieldTags}>
                        <span style={styles.typePill}>
                          <Icon size={12} />
                          {meta.label}
                        </span>
                        <span
                          style={
                            field.required !== false
                              ? styles.reqPill
                              : styles.optPill
                          }
                        >
                          {field.required !== false ? "Required" : "Optional"}
                        </span>
                      </div>
                    </div>

                    {field.helpText && (
                      <p style={styles.fieldHelp}>{field.helpText}</p>
                    )}

                    {field.type === "select" &&
                      Array.isArray(field.options) &&
                      field.options.length > 0 && (
                        <div style={styles.extraMeta}>
                          Options: {field.options.join(" • ")}
                        </div>
                      )}

                    {field.type === "file" && (
                      <div style={styles.extraMeta}>
                        Accepted image formats: {imageFormats} (Max 5 MB)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={styles.actionsBar}>
          {isStaff ? (
            <Link
              to={`/staff/services/${serviceId}/builder`}
              style={styles.primaryLinkBtn}
            >
              <SlidersHorizontal size={16} />
              <span>Edit Form Fields in Builder</span>
            </Link>
          ) : user?.role === "admin" ? null : (
            <>
              <AddToCartButton service={service} />
              {inCart && (
                <Link to="/cart" style={styles.cartLinkBtn}>
                  <ShoppingCart size={16} />
                  <span>Go to Cart &amp; Fill Fields →</span>
                </Link>
              )}
            </>
          )}
        </div>
      </article>

      {/* Verified Student Reviews for This Service */}
      <article style={styles.card}>
        <div style={styles.reviewsHeader}>
          <div>
            <h2 style={styles.fieldsTitle}>
              Student Reviews ({reviews.length})
            </h2>
            <p style={styles.reviewsSub}>
              Only students whose request was Approved or Completed can review
              this service.
            </p>
          </div>

          <Link to="/reviews" style={styles.viewAllLink}>
            View All Reviews →
          </Link>
        </div>

        {eligibleRequest && (
          <div style={styles.eligibleBanner}>
            <span>
              Your request{" "}
              {eligibleRequest.requestNumber
                ? `#${eligibleRequest.requestNumber}`
                : ""}{" "}
              is <strong>{eligibleRequest.status}</strong> — you can rate this
              service!
            </span>
            <Link
              to={`/reviews?requestId=${eligibleRequest._id}`}
              style={styles.primaryLinkBtn}
            >
              Write a Review →
            </Link>
          </div>
        )}

        {reviews.length === 0 ? (
          <p style={styles.noFieldsText}>
            No reviews have been submitted for this service yet.
          </p>
        ) : (
          <div style={styles.reviewsList}>
            {reviews.map((rev) => (
              <div key={rev.id} style={styles.reviewItem}>
                <div style={styles.reviewTop}>
                  <div>
                    <strong style={{ color: "#1A3E6C" }}>
                      {rev.reviewerName}
                    </strong>
                    {rev.requestNumber && (
                      <span style={styles.reqChip}>#{rev.requestNumber}</span>
                    )}
                  </div>

                  <span style={{ color: "#F5B301", fontSize: "1.05rem" }}>
                    {"★".repeat(rev.rating)}
                    <span style={{ color: "#cbd5e1" }}>
                      {"★".repeat(5 - rev.rating)}
                    </span>
                  </span>
                </div>

                <p style={styles.reviewComment}>{rev.comment}</p>

                <span style={styles.reviewDate}>
                  {new Date(rev.createdAt).toLocaleDateString("en-CA")}
                </span>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
}

const styles = {
  page: {
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  backLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    color: "#1A3E6C",
    fontWeight: "700",
    textDecoration: "none",
    alignSelf: "flex-start",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "3rem",
    textAlign: "center",
    color: "#1A3E6C",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "14px",
    padding: "2rem",
    color: "#991b1b",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "2rem",
    display: "flex",
    flexDirection: "column",
    gap: "1.2rem",
  },
  heroTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  badgesRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.55rem",
    flexWrap: "wrap",
  },
  categoryBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    backgroundColor: "#f1f5f9",
    color: "#3D6DA3",
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    fontSize: "0.82rem",
    fontWeight: "700",
  },
  popularBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    fontSize: "0.82rem",
    fontWeight: "700",
  },
  ratingBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    backgroundColor: "#FFF8E1",
    color: "#92400E",
    border: "1px solid #FDE68A",
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    fontSize: "0.82rem",
    fontWeight: "700",
  },
  feePaid: {
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    padding: "0.4rem 0.9rem",
    borderRadius: "8px",
    fontWeight: "800",
    fontSize: "1rem",
  },
  feeFree: {
    backgroundColor: "#ecfdf5",
    color: "#047857",
    padding: "0.4rem 0.9rem",
    borderRadius: "8px",
    fontWeight: "800",
    fontSize: "1rem",
  },
  title: {
    margin: 0,
    fontSize: "1.85rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  metaRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  metaChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    padding: "0.4rem 0.8rem",
    borderRadius: "8px",
    fontSize: "0.88rem",
    fontWeight: "600",
  },
  description: {
    margin: 0,
    color: "#334155",
    fontSize: "1rem",
    lineHeight: 1.65,
  },
  keywordsWrap: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.45rem",
  },
  keywordChip: {
    fontSize: "0.8rem",
    fontWeight: "600",
    color: "#475569",
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "0.2rem 0.65rem",
    borderRadius: "999px",
  },
  fieldsSection: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "1.25rem",
  },
  fieldsHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.5rem",
    marginBottom: "0.9rem",
  },
  fieldsTitle: {
    margin: 0,
    fontSize: "1.08rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  fieldsSubtitle: {
    fontSize: "0.84rem",
    fontWeight: "600",
    color: "#3D6DA3",
  },
  noFieldsText: {
    margin: 0,
    color: "#64748b",
    fontSize: "0.92rem",
  },
  fieldsList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  fieldItem: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    padding: "0.85rem 1rem",
  },
  fieldTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.5rem",
  },
  fieldLabel: {
    fontWeight: "700",
    color: "#1A3E6C",
    fontSize: "0.95rem",
  },
  fieldTags: {
    display: "flex",
    alignItems: "center",
    gap: "0.45rem",
  },
  typePill: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.3rem",
    backgroundColor: "#f1f5f9",
    color: "#334155",
    padding: "0.2rem 0.6rem",
    borderRadius: "999px",
    fontSize: "0.78rem",
    fontWeight: "700",
  },
  reqPill: {
    backgroundColor: "#fef2f2",
    color: "#b91c1c",
    border: "1px solid #fecaca",
    padding: "0.2rem 0.6rem",
    borderRadius: "999px",
    fontSize: "0.78rem",
    fontWeight: "700",
  },
  optPill: {
    backgroundColor: "#f1f5f9",
    color: "#475569",
    padding: "0.2rem 0.6rem",
    borderRadius: "999px",
    fontSize: "0.78rem",
    fontWeight: "600",
  },
  fieldHelp: {
    margin: "0.4rem 0 0",
    fontSize: "0.85rem",
    color: "#475569",
  },
  extraMeta: {
    marginTop: "0.35rem",
    fontSize: "0.82rem",
    color: "#3D6DA3",
    fontWeight: "600",
  },
  actionsBar: {
    display: "flex",
    alignItems: "center",
    gap: "0.85rem",
    flexWrap: "wrap",
    paddingTop: "0.5rem",
    borderTop: "1px solid #e2e8f0",
  },
  primaryLinkBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    padding: "0.65rem 1.15rem",
    borderRadius: "9px",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    fontWeight: "700",
    textDecoration: "none",
    fontSize: "0.92rem",
  },
  cartLinkBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    padding: "0.58rem 1rem",
    borderRadius: "8px",
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    color: "#1A3E6C",
    fontWeight: "700",
    textDecoration: "none",
    fontSize: "0.9rem",
  },
  reviewsHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem",
    flexWrap: "wrap",
  },
  reviewsSub: {
    margin: "0.25rem 0 0",
    fontSize: "0.86rem",
    color: "#64748b",
  },
  viewAllLink: {
    color: "#1A3E6C",
    fontWeight: "700",
    fontSize: "0.9rem",
    textDecoration: "none",
  },
  eligibleBanner: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #6ee7b7",
    color: "#065f46",
    borderRadius: "10px",
    padding: "0.85rem 1rem",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.75rem",
    fontSize: "0.92rem",
  },
  reviewsList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.8rem",
  },
  reviewItem: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "0.95rem 1.1rem",
  },
  reviewTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.5rem",
    marginBottom: "0.35rem",
  },
  reqChip: {
    marginLeft: "0.5rem",
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    color: "#1A3E6C",
    borderRadius: "6px",
    padding: "1px 6px",
    fontSize: "0.75rem",
    fontWeight: "700",
  },
  reviewComment: {
    margin: "0.25rem 0 0.4rem",
    color: "#334155",
    lineHeight: 1.5,
  },
  reviewDate: {
    fontSize: "0.78rem",
    color: "#64748b",
  },
};
