import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Clock,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import AddToCartButton from "../components/AddToCartButton";
import { useAuth } from "../context/AuthCtx";
import { getServiceId, useCart } from "../context/CartCtx";
import { serviceCatalogService } from "../services/serviceCatalogService";
import {
  filterAndSortServices,
  getHighlightedSegments,
} from "../utils/serviceSearch";
import "./ServicesPage.css";

const QUICK_SEARCH_TERMS = [
  "Transcript",
  "ID Card",
  "Certificate",
  "Maintenance",
  "Wi-Fi",
  "Graduation",
  "Free",
];

/**
 * Integration point for the upcoming Service Details page (for students/public).
 * Once the ServiceDetailsPage route is ready, connect cards to this path.
 */
const getServiceDetailsPath = (serviceId) => `/services/${serviceId}`;

function HighlightedText({ text, query }) {
  const segments = getHighlightedSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark className="search-highlight" key={`${segment.text}-${index}`}>
            {segment.text}
          </mark>
        ) : (
          <span key={`${segment.text}-${index}`}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export default function ServicesPage() {
  const { user, loading: authLoading } = useAuth();
  const { cartCount } = useCart();
  const isStaff = user?.role === "staff";

  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "All",
  );
  const [feeType, setFeeType] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");
  const [detailsNoticeId, setDetailsNoticeId] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchServicesForRole = useCallback(async (staffMode) => {
    const response = staffMode
      ? await serviceCatalogService.getManageServices()
      : await serviceCatalogService.getPublicServices();
    return Array.isArray(response?.data) ? response.data : [];
  }, []);

  const handleRetry = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchServicesForRole(isStaff);
      setServices(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load services from the server. Please make sure the backend is running.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    const initLoad = async () => {
      try {
        const data = await fetchServicesForRole(isStaff);
        if (!cancelled) {
          setServices(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Failed to load services from the server. Please make sure the backend is running.",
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
  }, [authLoading, isStaff, fetchServicesForRole]);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(services.map((service) => service.category).filter(Boolean)),
      ),
    ],
    [services],
  );

  // If a ?category= param isn't present in the loaded catalog, fall back to "All"
  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : "All";

  // Allow pressing "/" anywhere outside inputs to jump right to the search bar
  useEffect(() => {
    const handleGlobalKeyDown = (event) => {
      if (event.key !== "/") return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    const nextParams = new URLSearchParams(searchParams);
    if (category === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", category);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setQuery("");
    setSelectedCategory("All");
    setFeeType("all");
    setSortBy("relevance");
    setSearchParams({}, { replace: true });
    searchInputRef.current?.focus();
  };

  const handleStaffDelete = async (serviceId) => {
    setDeletingId(serviceId);
    setActionError("");
    try {
      await serviceCatalogService.deleteService(serviceId);
      setServices((prev) =>
        prev.filter((item) => getServiceId(item) !== serviceId),
      );
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to delete service.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const searchResults = useMemo(
    () =>
      filterAndSortServices(services, {
        query,
        category: activeCategory,
        feeType,
        sortBy,
      }),
    [services, query, activeCategory, feeType, sortBy],
  );

  const hasActiveFilters =
    Boolean(query.trim()) ||
    activeCategory !== "All" ||
    feeType !== "all" ||
    sortBy !== "relevance";

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape" && query) {
      setQuery("");
    }
  };

  return (
    <section className="services-page">
      {/* Page Header */}
      <header className="services-hero">
        <div>
          <span className="services-hero-eyebrow">UniPortal Directory</span>
          <h1>
            University Services
            <span className="services-total-badge">
              {services.length} {isStaff ? "total" : "available"}
            </span>
          </h1>
          <p>
            {isStaff
              ? "Browse all university services (including drafts), search by name or keywords, edit, delete, or configure student requirement fields."
              : "Browse all available university services, search instantly by service name or related keywords, and add what you need to your cart."}
          </p>
        </div>

        {isStaff ? (
          <Link to="/staff/services/new" className="services-cart-cta">
            <Plus size={18} />
            <span>Create Service &amp; Fields</span>
          </Link>
        ) : (
          <Link to="/cart" className="services-cart-cta">
            <ShoppingCart size={18} />
            <span>View Cart ({cartCount})</span>
          </Link>
        )}
      </header>

      {/* Search & Filters Card */}
      <div className="services-controls-card">
        <div className="search-input-wrapper">
          <Search
            size={19}
            className="search-leading-icon"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="services-search-input"
            placeholder="Search by service name or keywords (e.g., transcript, lost card, wifi, dorm)..."
            aria-label="Search university services"
          />

          <div className="search-right-actions">
            {query ? (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                title="Clear search (Esc)"
              >
                <X size={15} />
              </button>
            ) : (
              <kbd className="search-shortcut-kbd" title="Press / to search">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Quick keyword suggestions */}
        <div className="search-suggestions-row">
          <span className="suggestions-label">Quick search:</span>
          {QUICK_SEARCH_TERMS.map((term) => {
            const isActive =
              query.trim().toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                className={`suggestion-chip ${isActive ? "active" : ""}`}
                onClick={() => setQuery(isActive ? "" : term)}
              >
                {term}
              </button>
            );
          })}
        </div>

        {/* Category & Secondary Filters */}
        <div className="filters-toolbar">
          <div className="category-pills" role="group" aria-label="Categories">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`category-pill ${
                  activeCategory === category ? "active" : ""
                }`}
                onClick={() => handleCategoryChange(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="select-controls">
            <select
              className="filter-select"
              value={feeType}
              onChange={(e) => setFeeType(e.target.value)}
              aria-label="Filter by fee"
            >
              <option value="all">All Fees</option>
              <option value="free">Free Services Only</option>
              <option value="paid">Paid Services Only</option>
            </select>

            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort services"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="name-asc">Sort: Name (A–Z)</option>
              <option value="fee-asc">Sort: Fee (Low to High)</option>
              <option value="fee-desc">Sort: Fee (High to Low)</option>
            </select>
          </div>
        </div>
      </div>

      {actionError && (
        <div
          className="services-error-card"
          role="alert"
          style={{ padding: "14px 18px", marginBottom: "16px" }}
        >
          {actionError}
        </div>
      )}

      {/* Loading / Error / Results */}
      {loading ? (
        <div className="services-state-card" role="status">
          <Loader2 size={28} className="services-spinner" aria-hidden="true" />
          <p>Loading university services...</p>
        </div>
      ) : error ? (
        <div className="services-error-card" role="alert">
          <AlertCircle size={28} aria-hidden="true" />
          <h2>Unable to load services</h2>
          <p>{error}</p>
          <button
            type="button"
            className="no-results-reset-btn"
            onClick={handleRetry}
          >
            <RefreshCw
              size={15}
              style={{ marginRight: "6px", verticalAlign: "-2px" }}
            />
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* Live Results Bar */}
          <div className="results-status-bar">
            <span
              className="results-count-text"
              role="status"
              aria-live="polite"
            >
              Showing <strong>{searchResults.length}</strong> of{" "}
              <strong>{services.length}</strong> services
              {query.trim() ? (
                <>
                  {" "}
                  for <strong>&ldquo;{query.trim()}&rdquo;</strong>
                </>
              ) : null}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                className="reset-filters-btn"
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Results Grid or Empty State */}
          {searchResults.length === 0 ? (
            <div className="no-results-card" role="status">
              <div className="no-results-icon" aria-hidden="true">
                <SearchX size={30} />
              </div>
              <h2>No Results Found</h2>
              <p>
                {services.length === 0
                  ? "No services are currently in the catalog yet."
                  : query.trim()
                    ? `We couldn't find any services matching "${query.trim()}" with the current filters.`
                    : "No services match the selected category or fee filter."}
              </p>

              {services.length > 0 && (
                <div className="no-results-actions">
                  <button
                    type="button"
                    className="no-results-reset-btn"
                    onClick={handleResetFilters}
                  >
                    Clear Search & Filters
                  </button>
                  {QUICK_SEARCH_TERMS.slice(0, 4).map((term) => (
                    <button
                      key={term}
                      type="button"
                      className="suggestion-chip"
                      onClick={() => {
                        setSelectedCategory("All");
                        setFeeType("all");
                        setQuery(term);
                      }}
                    >
                      Try &ldquo;{term}&rdquo;
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="services-catalog-grid">
              {searchResults.map(({ service, matchedKeywords }) => {
                const serviceId = getServiceId(service);
                const fee = Number(service.fee) || 0;
                const isDraft = service.status === "draft";
                const fieldsCount = Array.isArray(service.formFields)
                  ? service.formFields.length
                  : 0;
                const visibleKeywords =
                  query.trim() && matchedKeywords.length > 0
                    ? matchedKeywords.slice(0, 3)
                    : (service.keywords || []).slice(0, 3);
                const isNoticeOpen = detailsNoticeId === serviceId;
                const isConfirmingDelete = confirmDeleteId === serviceId;
                const isDeleting = deletingId === serviceId;

                return (
                  <article
                    className={`catalog-service-card ${
                      isStaff && isDraft ? "is-draft" : ""
                    }`}
                    key={serviceId}
                  >
                    <div className="catalog-card-top">
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          flexWrap: "wrap",
                        }}
                      >
                        <span className="catalog-category-badge">
                          <Tag size={12} aria-hidden="true" />
                          {service.category}
                        </span>

                        {isStaff && (
                          <span
                            className={`catalog-status-badge ${
                              isDraft ? "draft" : "active"
                            }`}
                          >
                            {isDraft ? "Draft" : "Active"}
                          </span>
                        )}
                      </div>

                      <span
                        className={`catalog-fee-badge ${
                          fee > 0 ? "paid" : "free"
                        }`}
                      >
                        {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                      </span>
                    </div>

                    <h2 className="catalog-card-title">
                      <HighlightedText text={service.title} query={query} />
                    </h2>

                    {service.department && (
                      <div className="catalog-department">
                        {service.department}
                      </div>
                    )}

                    <p className="catalog-card-desc">
                      <HighlightedText
                        text={service.description}
                        query={query}
                      />
                    </p>

                    <div className="catalog-meta-row">
                      {service.processingTime && (
                        <span className="processing-badge">
                          <Clock size={13} aria-hidden="true" />
                          {service.processingTime}
                        </span>
                      )}

                      {isStaff && (
                        <span className="popular-pill">
                          {fieldsCount}{" "}
                          {fieldsCount === 1 ? "field" : "fields"}
                        </span>
                      )}

                      {!isStaff && service.popular && (
                        <span className="popular-pill">
                          <Sparkles size={13} aria-hidden="true" />
                          Popular
                        </span>
                      )}
                    </div>

                    {visibleKeywords.length > 0 && (
                      <div className="catalog-keywords-row">
                        {query.trim() && matchedKeywords.length > 0 && (
                          <span className="matched-label">Matched:</span>
                        )}
                        {visibleKeywords.map((kw) => (
                          <span
                            key={kw}
                            className={`keyword-tag ${
                              query.trim() && matchedKeywords.includes(kw)
                                ? "matched"
                                : ""
                            }`}
                          >
                            #{kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {isStaff ? (
                      <div className="catalog-card-actions">
                        {!isConfirmingDelete ? (
                          <>
                            <Link
                              to={`/staff/services?edit=${serviceId}`}
                              className="staff-card-btn"
                            >
                              <Edit3 size={14} />
                              <span>Edit</span>
                            </Link>

                            <button
                              type="button"
                              className="staff-card-btn danger"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(serviceId)}
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>

                            <Link
                              to={`/staff/services/${serviceId}/builder`}
                              className="staff-card-btn builder"
                            >
                              <SlidersHorizontal size={14} />
                              <span>Fields ({fieldsCount})</span>
                            </Link>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="staff-card-btn danger-solid"
                              disabled={isDeleting}
                              onClick={() => handleStaffDelete(serviceId)}
                            >
                              {isDeleting ? "Deleting..." : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              className="staff-card-btn"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="catalog-card-actions">
                          <AddToCartButton
                            service={service}
                            style={{ flex: 1 }}
                          />

                          {/*
                            INTEGRATION PLACEHOLDER:
                            Once the Service Details page (/services/:id) is implemented,
                            replace this placeholder button with:
                            <Link to={getServiceDetailsPath(serviceId)} className="details-placeholder-btn">
                              Details →
                            </Link>
                          */}
                          <button
                            type="button"
                            className="details-placeholder-btn"
                            data-service-details-path={getServiceDetailsPath(
                              serviceId,
                            )}
                            title="Service details page will be linked here"
                            onClick={() =>
                              setDetailsNoticeId(
                                isNoticeOpen ? null : serviceId,
                              )
                            }
                          >
                            Details
                          </button>
                        </div>

                        {isNoticeOpen && (
                          <p className="details-placeholder-note">
                            Service details page will be linked here soon (
                            {getServiceDetailsPath(serviceId)}).
                          </p>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
