import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Clock,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  SearchX,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import AddToCartButton from "../components/AddToCartButton";
import Pagination from "../components/Pagination";
import YouTubeSearchBox from "../components/YouTubeSearchBox";
import { useAuth } from "../context/AuthCtx";
import { getServiceId, useCart } from "../context/CartCtx";
import { serviceCatalogService } from "../services/serviceCatalogService";
import {
  getHighlightedSegments,
  tokenizeQuery,
} from "../utils/serviceSearch";
import "./ServicesPage.css";

const PAGE_SIZE = 6;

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
 * Path to the Service Details page for students/public.
 */
const getServiceDetailsPath = (serviceId) => `/services/${serviceId}`;

const getMatchedKeywordsForDisplay = (service, query) => {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0 || !Array.isArray(service?.keywords)) {
    return [];
  }
  return service.keywords.filter((kw) => {
    const lowerKw = String(kw || "").toLowerCase();
    return tokens.some(
      (token) => lowerKw.includes(token) || token.includes(lowerKw),
    );
  });
};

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
  const controlsRef = useRef(null);

  const initialPage = Math.max(1, Number(searchParams.get("page")) || 1);
  const initialQuery = searchParams.get("q") || "";

  const [services, setServices] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(initialPage);
  const [reloadTick, setReloadTick] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "All",
  );
  const [feeType, setFeeType] = useState(searchParams.get("feeType") || "all");
  const [sortBy, setSortBy] = useState(
    searchParams.get("sortBy") || "relevance",
  );

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const syncSearchParams = useCallback(
    ({ nextQuery, nextCategory, nextFeeType, nextSortBy, nextPage }) => {
      const nextParams = new URLSearchParams();
      if (nextQuery && nextQuery.trim()) nextParams.set("q", nextQuery.trim());
      if (nextCategory && nextCategory !== "All") {
        nextParams.set("category", nextCategory);
      }
      if (nextFeeType && nextFeeType !== "all") {
        nextParams.set("feeType", nextFeeType);
      }
      if (nextSortBy && nextSortBy !== "relevance") {
        nextParams.set("sortBy", nextSortBy);
      }
      if (nextPage && nextPage > 1) {
        nextParams.set("page", String(nextPage));
      }
      setSearchParams(nextParams, { replace: true });
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (authLoading) return undefined;

    let cancelled = false;
    const loadPage = async () => {
      setLoading(true);
      setError("");
      try {
        const params = {
          page,
          limit: PAGE_SIZE,
          q: activeQuery,
          category: selectedCategory,
          feeType,
          sortBy,
        };
        const response = isStaff
          ? await serviceCatalogService.getManageServices(params)
          : await serviceCatalogService.getPublicServices(params);

        if (cancelled) return;

        const incoming = Array.isArray(response?.data) ? response.data : [];
        const cats = Array.isArray(response?.categories)
          ? response.categories
          : [];
        const nextTotal = Number(response?.total ?? incoming.length);
        const nextTotalPages = Math.max(1, Number(response?.totalPages) || 1);
        const safePage = Number(response?.page) || page;

        setServices(incoming);
        setServerCategories(cats);
        setTotalCount(nextTotal);
        setTotalPages(nextTotalPages);
        if (safePage !== page) {
          setPage(safePage);
        }

        if (
          !activeQuery.trim() &&
          selectedCategory === "All" &&
          feeType === "all"
        ) {
          setCatalogTotal(nextTotal);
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

    loadPage();
    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    isStaff,
    page,
    activeQuery,
    selectedCategory,
    feeType,
    sortBy,
    reloadTick,
  ]);

  const categories = useMemo(
    () => ["All", ...serverCategories],
    [serverCategories],
  );

  const activeCategory =
    selectedCategory === "All" || categories.includes(selectedCategory)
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

  const fetchSuggestions = useCallback(
    async (trimmedQuery) => {
      const response = isStaff
        ? await serviceCatalogService.getManageServiceSuggestions({
            q: trimmedQuery,
            category: activeCategory,
            feeType,
            limit: 8,
          })
        : await serviceCatalogService.getServiceSuggestions({
            q: trimmedQuery,
            category: activeCategory,
            feeType,
            limit: 8,
          });
      return Array.isArray(response?.suggestions) ? response.suggestions : [];
    },
    [isStaff, activeCategory, feeType],
  );

  const executeBackendSearch = (queryToRun) => {
    const clean = String(queryToRun || "").trim();
    setInputValue(clean);
    setActiveQuery(clean);
    setPage(1);
    syncSearchParams({
      nextQuery: clean,
      nextCategory: activeCategory,
      nextFeeType: feeType,
      nextSortBy: sortBy,
      nextPage: 1,
    });
  };

  const handleClearSearch = () => {
    setInputValue("");
    setActiveQuery("");
    setPage(1);
    syncSearchParams({
      nextQuery: "",
      nextCategory: activeCategory,
      nextFeeType: feeType,
      nextSortBy: sortBy,
      nextPage: 1,
    });
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setPage(1);
    syncSearchParams({
      nextQuery: activeQuery,
      nextCategory: category,
      nextFeeType: feeType,
      nextSortBy: sortBy,
      nextPage: 1,
    });
  };

  const handleFeeTypeChange = (nextFee) => {
    setFeeType(nextFee);
    setPage(1);
    syncSearchParams({
      nextQuery: activeQuery,
      nextCategory: activeCategory,
      nextFeeType: nextFee,
      nextSortBy: sortBy,
      nextPage: 1,
    });
  };

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    setPage(1);
    syncSearchParams({
      nextQuery: activeQuery,
      nextCategory: activeCategory,
      nextFeeType: feeType,
      nextSortBy: nextSort,
      nextPage: 1,
    });
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    syncSearchParams({
      nextQuery: activeQuery,
      nextCategory: activeCategory,
      nextFeeType: feeType,
      nextSortBy: sortBy,
      nextPage,
    });
    controlsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilters = () => {
    setInputValue("");
    setActiveQuery("");
    setSelectedCategory("All");
    setFeeType("all");
    setSortBy("relevance");
    setPage(1);
    setSearchParams({}, { replace: true });
    searchInputRef.current?.focus();
  };

  const handleRetry = () => {
    setReloadTick((prev) => prev + 1);
  };

  const handleStaffDelete = async (serviceId) => {
    setDeletingId(serviceId);
    setActionError("");
    try {
      await serviceCatalogService.deleteService(serviceId);
      setConfirmDeleteId(null);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to delete service.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const hasActiveFilters =
    Boolean(activeQuery.trim()) ||
    activeCategory !== "All" ||
    feeType !== "all" ||
    sortBy !== "relevance";

  const startItem = totalCount > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const endItem = Math.min(page * PAGE_SIZE, totalCount);
  const badgeTotal = catalogTotal || totalCount;

  return (
    <section className="services-page">
      {/* Page Header */}
      <header className="services-hero">
        <div>
          <span className="services-hero-eyebrow">UniPortal Directory</span>
          <h1>
            University Services
            <span className="services-total-badge">
              {badgeTotal} {isStaff ? "total" : "available"}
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
        ) : user?.role !== "admin" ? (
          <Link to="/cart" className="services-cart-cta">
            <ShoppingCart size={18} />
            <span>View Cart ({cartCount})</span>
          </Link>
        ) : null}
      </header>

      {/* Search & Filters Card */}
      <div ref={controlsRef} className="services-controls-card">
        <YouTubeSearchBox
          value={inputValue}
          onValueChange={setInputValue}
          onSubmitSearch={executeBackendSearch}
          onClear={handleClearSearch}
          fetchSuggestions={fetchSuggestions}
          placeholder="Search services by title or close keywords (e.g., transcript, lost card, wifi)..."
          ariaLabel="Search university services"
          inputRef={searchInputRef}
          showShortcutHint
          emptyHint="Press Enter to search full details."
          renderSuggestionMeta={(sug) => (
            <span className="yt-suggestion-meta">
              {isStaff && (
                <span
                  className={`yt-suggestion-status-badge ${
                    sug.status === "draft" ? "draft" : "active"
                  }`}
                >
                  {sug.status === "draft" ? "Draft" : "Active"}
                </span>
              )}
              {sug.category && (
                <span className="yt-suggestion-cat">{sug.category}</span>
              )}
            </span>
          )}
        />

        {/* Quick keyword suggestions */}
        <div className="search-suggestions-row">
          <span className="suggestions-label">Quick search:</span>
          {QUICK_SEARCH_TERMS.map((term) => {
            const isActive =
              activeQuery.trim().toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                className={`suggestion-chip ${isActive ? "active" : ""}`}
                onClick={() => executeBackendSearch(isActive ? "" : term)}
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
              onChange={(e) => handleFeeTypeChange(e.target.value)}
              aria-label="Filter by fee"
            >
              <option value="all">All Fees</option>
              <option value="free">Free Services Only</option>
              <option value="paid">Paid Services Only</option>
            </select>

            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              aria-label="Sort services"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="name-asc">Sort: Name (A–Z)</option>
              <option value="fee-asc">Sort: Fee (Low to High)</option>
              <option value="fee-desc">Sort: Fee (High to Low)</option>
            </select>
          </div>
        </div>

        {activeQuery.trim() && (
          <div className="services-active-query-bar">
            <span>
              Showing database results for:{" "}
              <strong>&ldquo;{activeQuery.trim()}&rdquo;</strong> ({totalCount}{" "}
              {totalCount === 1 ? "result" : "results"})
            </span>
            <button
              type="button"
              className="services-reset-query-btn"
              onClick={handleClearSearch}
            >
              Back to All Services
            </button>
          </div>
        )}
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
              {totalCount > 0 ? (
                <>
                  Showing{" "}
                  <strong>
                    {startItem}&ndash;{endItem}
                  </strong>{" "}
                  of <strong>{totalCount}</strong>{" "}
                  {totalCount === 1 ? "service" : "services"}
                </>
              ) : (
                <>
                  Showing <strong>0</strong> services
                </>
              )}
              {activeQuery.trim() ? (
                <>
                  {" "}
                  for <strong>&ldquo;{activeQuery.trim()}&rdquo;</strong>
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
          {services.length === 0 ? (
            <div className="no-results-card" role="status">
              <div className="no-results-icon" aria-hidden="true">
                <SearchX size={30} />
              </div>
              <h2>No Results Found</h2>
              <p>
                {badgeTotal === 0
                  ? "No services are currently in the catalog yet."
                  : activeQuery.trim()
                    ? `We couldn't find any services matching "${activeQuery.trim()}" with the current filters.`
                    : "No services match the selected category or fee filter."}
              </p>

              {(badgeTotal > 0 || hasActiveFilters) && (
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
                        executeBackendSearch(term);
                      }}
                    >
                      Try &ldquo;{term}&rdquo;
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="services-catalog-grid">
                {services.map((service) => {
                  const serviceId = getServiceId(service);
                  const fee = Number(service.fee) || 0;
                  const isDraft = service.status === "draft";
                  const fieldsCount = Array.isArray(service.formFields)
                    ? service.formFields.length
                    : 0;
                  const matchedKeywords = getMatchedKeywordsForDisplay(
                    service,
                    activeQuery,
                  );
                  const visibleKeywords =
                    activeQuery.trim() && matchedKeywords.length > 0
                      ? matchedKeywords.slice(0, 3)
                      : (service.keywords || []).slice(0, 3);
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
                        <HighlightedText
                          text={service.title}
                          query={activeQuery}
                        />
                      </h2>

                      {service.department && (
                        <div className="catalog-department">
                          {service.department}
                        </div>
                      )}

                      <p className="catalog-card-desc">
                        <HighlightedText
                          text={service.description}
                          query={activeQuery}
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
                          {activeQuery.trim() && matchedKeywords.length > 0 && (
                            <span className="matched-label">Matched:</span>
                          )}
                          {visibleKeywords.map((kw) => (
                            <span
                              key={kw}
                              className={`keyword-tag ${
                                activeQuery.trim() &&
                                matchedKeywords.includes(kw)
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
                        <div className="catalog-card-actions">
                          {user?.role !== "admin" && (
                            <AddToCartButton
                              service={service}
                              style={{ flex: 1 }}
                            />
                          )}

                          <Link
                            to={getServiceDetailsPath(serviceId)}
                            className="details-placeholder-btn"
                            style={{
                              textDecoration: "none",
                              ...(user?.role === "admin" ? { flex: 1 } : {}),
                            }}
                          >
                            Details →
                          </Link>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalCount}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
                itemLabel="services"
              />
            </>
          )}
        </>
      )}
    </section>
  );
}