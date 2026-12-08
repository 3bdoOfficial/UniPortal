import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  ExternalLink,
  Loader2,
  Megaphone,
  Pin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthCtx";
import { announcementService } from "../services/announcementService";
import { resolveImageUrl } from "../utils/imageUrl";

const PAGE_SIZE = 5;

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

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const isStaff = user?.role === "staff";

  const searchContainerRef = useRef(null);
  const loadMoreRef = useRef(null);

  const [announcements, setAnnouncements] = useState([]);
  const [categories, setCategories] = useState(["All"]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // Search & suggestion states (powered completely by Backend)
  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const fetchFeedPage = useCallback(
    async ({ targetPage, queryText, category, append }) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError("");
      }

      try {
        const res = await announcementService.getAnnouncements({
          page: targetPage,
          limit: PAGE_SIZE,
          q: queryText,
          category,
        });

        const incoming = Array.isArray(res?.data) ? res.data : [];
        const serverCategories = Array.isArray(res?.categories)
          ? res.categories
          : [];

        if (serverCategories.length > 0) {
          setCategories(["All", ...serverCategories]);
        }

        setTotalCount(Number(res?.total) || incoming.length);
        setHasMore(Boolean(res?.hasMore));
        setPage(targetPage);

        if (append) {
          setAnnouncements((prev) => {
            const existingIds = new Set(prev.map((item) => item._id));
            const fresh = incoming.filter((item) => !existingIds.has(item._id));
            return [...prev, ...fresh];
          });
        } else {
          setAnnouncements(incoming);
        }
      } catch (err) {
        if (!append) {
          setError(
            err.response?.data?.message ||
              "Failed to load announcements from the server.",
          );
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  // Initial load + reload whenever activeQuery or selectedCategory changes
  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await announcementService.getAnnouncements({
          page: 1,
          limit: PAGE_SIZE,
          q: activeQuery,
          category: selectedCategory,
        });
        if (cancelled) return;

        const incoming = Array.isArray(res?.data) ? res.data : [];
        const serverCategories = Array.isArray(res?.categories)
          ? res.categories
          : [];

        if (serverCategories.length > 0) {
          setCategories(["All", ...serverCategories]);
        }
        setAnnouncements(incoming);
        setTotalCount(Number(res?.total) || incoming.length);
        setHasMore(Boolean(res?.hasMore));
        setPage(1);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Failed to load announcements from the server.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [activeQuery, selectedCategory]);

  // Infinite scroll observer (social-media style)
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first?.isIntersecting && hasMore && !loading && !loadingMore) {
          fetchFeedPage({
            targetPage: page + 1,
            queryText: activeQuery,
            category: selectedCategory,
            append: true,
          });
        }
      },
      { rootMargin: "160px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    hasMore,
    loading,
    loadingMore,
    page,
    activeQuery,
    selectedCategory,
    fetchFeedPage,
  ]);

  // Debounced YouTube-style backend title suggestions
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const res = await announcementService.getSuggestions(
          trimmed,
          selectedCategory,
          8,
        );
        if (!cancelled) {
          setSuggestions(
            Array.isArray(res?.suggestions) ? res.suggestions : [],
          );
        }
      } catch {
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setSuggestionsLoading(false);
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [inputValue, selectedCategory]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
        setHighlightedIdx(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const executeBackendSearch = (queryToRun) => {
    const clean = String(queryToRun || "").trim();
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    setInputValue(clean);
    setActiveQuery(clean);
  };

  const handleClearSearch = () => {
    setInputValue("");
    setActiveQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setHighlightedIdx(-1);
  };

  const handleInputKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") {
        e.preventDefault();
        executeBackendSearch(inputValue);
      } else if (e.key === "Escape") {
        setShowSuggestions(false);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0 && suggestions[highlightedIdx]) {
        executeBackendSearch(suggestions[highlightedIdx].title);
      } else {
        executeBackendSearch(inputValue);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setHighlightedIdx(-1);
    }
  };

  const handleRetry = () => {
    fetchFeedPage({
      targetPage: 1,
      queryText: activeQuery,
      category: selectedCategory,
      append: false,
    });
  };

  return (
    <section style={styles.page}>
      <header style={styles.hero}>
        <div>
          <span style={styles.heroEyebrow}>UniPortal Newsroom</span>
          <h1 style={styles.heroTitle}>
            <Megaphone size={28} />
            <span>University Announcements</span>
            <span style={styles.countBadge}>{totalCount}</span>
          </h1>
          <p style={styles.heroSubtitle}>
            Stay up to date with official university news, academic schedules,
            and campus announcements.
          </p>
        </div>

        {isStaff && (
          <Link to="/staff/announcements" style={styles.manageBtn}>
            <SlidersHorizontal size={16} />
            <span>Manage Announcements</span>
          </Link>
        )}
      </header>

      {/* YouTube-style Backend Search & Category Filters */}
      <div style={styles.controlsCard}>
        <div ref={searchContainerRef} style={styles.searchOuter}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeBackendSearch(inputValue);
            }}
            style={styles.searchForm}
          >
            <div style={styles.searchInputWrap}>
              <Search size={18} style={styles.searchIcon} />
              <input
                type="text"
                value={inputValue}
                onFocus={() => {
                  if (inputValue.trim()) setShowSuggestions(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setInputValue(val);
                  setHighlightedIdx(-1);
                  const hasText = Boolean(val.trim());
                  setShowSuggestions(hasText);
                  if (!hasText) {
                    setSuggestions([]);
                    setSuggestionsLoading(false);
                    if (activeQuery) setActiveQuery("");
                  }
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search announcements by title..."
                aria-label="Search announcements"
                autoComplete="off"
                style={styles.searchInput}
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  style={styles.clearBtn}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button type="submit" style={styles.searchSubmitBtn}>
              <Search size={16} />
              <span>Search</span>
            </button>
          </form>

          {/* YouTube-like Suggestions Dropdown */}
          {showSuggestions && inputValue.trim() && (
            <div style={styles.suggestionsDropdown} role="listbox">
              {suggestionsLoading ? (
                <div style={styles.suggestionStatus}>
                  <Loader2
                    size={15}
                    style={{ animation: "services-spin 0.9s linear infinite" }}
                  />
                  <span>Searching titles...</span>
                </div>
              ) : suggestions.length === 0 ? (
                <div style={styles.suggestionStatus}>
                  <span>
                    No close title matches for &ldquo;{inputValue.trim()}&rdquo;.
                    Press Enter to search full text.
                  </span>
                </div>
              ) : (
                suggestions.map((sug, idx) => {
                  const isHighlighted = idx === highlightedIdx;
                  return (
                    <button
                      key={sug._id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => executeBackendSearch(sug.title)}
                      style={{
                        ...styles.suggestionItem,
                        ...(isHighlighted ? styles.suggestionItemActive : {}),
                      }}
                    >
                      <Search size={15} style={{ color: "#3D6DA3", flexShrink: 0 }} />
                      <span style={styles.suggestionTitle}>{sug.title}</span>
                      <span style={styles.suggestionCat}>{sug.category}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div style={styles.categoryRow} role="group" aria-label="Categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={{
                ...styles.categoryPill,
                ...(selectedCategory === cat ? styles.categoryPillActive : {}),
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {activeQuery && (
          <div style={styles.activeQueryBar}>
            <span>
              Showing database results for:{" "}
              <strong>&ldquo;{activeQuery}&rdquo;</strong> ({totalCount}{" "}
              {totalCount === 1 ? "result" : "results"})
            </span>
            <button
              type="button"
              onClick={handleClearSearch}
              style={styles.resetSearchBtn}
            >
              Back to All Announcements
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={styles.stateCard} role="status">
          <Loader2
            size={28}
            style={{ animation: "services-spin 0.9s linear infinite" }}
          />
          <p style={{ margin: "0.75rem 0 0" }}>Loading announcements...</p>
        </div>
      ) : error ? (
        <div style={styles.errorCard} role="alert">
          <AlertCircle size={26} />
          <h2 style={{ margin: "0.5rem 0 0.35rem" }}>
            Unable to load announcements
          </h2>
          <p style={{ margin: "0 0 1rem" }}>{error}</p>
          <button type="button" onClick={handleRetry} style={styles.retryBtn}>
            <RefreshCw size={15} />
            <span>Try Again</span>
          </button>
        </div>
      ) : announcements.length === 0 ? (
        <div style={styles.stateCard} role="status">
          <Megaphone size={32} style={{ color: "#3D6DA3" }} />
          <h2 style={{ margin: "0.6rem 0 0.35rem", color: "#1A3E6C" }}>
            {activeQuery || selectedCategory !== "All"
              ? "No Matching Announcements"
              : "No Announcements Yet"}
          </h2>
          <p style={{ margin: "0 0 1rem", color: "#475569" }}>
            {activeQuery || selectedCategory !== "All"
              ? "No announcements in the database match your search or selected category."
              : "Check back later for official university news and updates."}
          </p>
          {(activeQuery || selectedCategory !== "All") && (
            <button
              type="button"
              onClick={() => {
                handleClearSearch();
                setSelectedCategory("All");
              }}
              style={styles.retryBtn}
            >
              Show All Announcements
            </button>
          )}
        </div>
      ) : (
        <>
          <div style={styles.list}>
            {announcements.map((item) => {
              const imageSrc = resolveImageUrl(item.imageUrl);
              const authorName = item.createdBy
                ? `${item.createdBy.firstName || ""} ${
                    item.createdBy.lastName || ""
                  }`.trim()
                : "";

              return (
                <article
                  key={item._id}
                  id={`announcement-${item._id}`}
                  style={{
                    ...styles.card,
                    ...(item.pinned ? styles.pinnedCard : {}),
                  }}
                >
                  <div style={styles.cardTop}>
                    <div style={styles.badgesRow}>
                      {item.pinned && (
                        <span style={styles.pinnedBadge}>
                          <Pin size={12} />
                          Pinned
                        </span>
                      )}

                      <span style={styles.categoryBadge}>
                        <Tag size={12} />
                        {item.category}
                      </span>
                    </div>

                    <div style={styles.metaGroup}>
                      {authorName && (
                        <span style={styles.metaItem}>
                          <UserRound size={13} />
                          <span>{authorName}</span>
                        </span>
                      )}
                      <span style={styles.metaItem}>
                        <CalendarDays size={13} />
                        <span>{formatDate(item.createdAt)}</span>
                      </span>
                    </div>
                  </div>

                  <h2 style={styles.cardTitle}>{item.title}</h2>

                  <p style={styles.cardContent}>{item.content}</p>

                  {imageSrc && (
                    <div style={styles.imageWrap}>
                      <a
                        href={imageSrc}
                        target="_blank"
                        rel="noreferrer"
                        title="Open full image"
                      >
                        <img
                          src={imageSrc}
                          alt={item.title}
                          style={styles.cardImage}
                        />
                      </a>
                      <a
                        href={imageSrc}
                        target="_blank"
                        rel="noreferrer"
                        style={styles.openImageLink}
                      >
                        <span>View Full Image</span>
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Infinite Scroll Sentinel & Status */}
          <div ref={loadMoreRef} style={styles.scrollFooter}>
            {loadingMore ? (
              <div style={styles.loadingMoreRow}>
                <Loader2
                  size={20}
                  style={{ animation: "services-spin 0.9s linear infinite" }}
                />
                <span>Loading more announcements...</span>
              </div>
            ) : hasMore ? (
              <button
                type="button"
                onClick={() =>
                  fetchFeedPage({
                    targetPage: page + 1,
                    queryText: activeQuery,
                    category: selectedCategory,
                    append: true,
                  })
                }
                style={styles.loadMoreBtn}
              >
                Load More Announcements ({announcements.length} of {totalCount})
              </button>
            ) : (
              <span style={styles.endText}>
                You&apos;ve reached the end ({announcements.length} of{" "}
                {totalCount} announcements)
              </span>
            )}
          </div>
        </>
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
    padding: "28px 32px",
    marginBottom: "22px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },
  heroEyebrow: {
    display: "inline-block",
    color: "#C6D6EC",
    fontSize: "12px",
    fontWeight: "700",
    letterSpacing: "1px",
    textTransform: "uppercase",
    marginBottom: "8px",
  },
  heroTitle: {
    margin: "0 0 8px",
    fontSize: "30px",
    fontWeight: "800",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  countBadge: {
    backgroundColor: "#3D6DA3",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "700",
    padding: "3px 12px",
    borderRadius: "999px",
  },
  heroSubtitle: {
    margin: 0,
    color: "#e2ecf7",
    fontSize: "15px",
    maxWidth: "620px",
    lineHeight: 1.55,
  },
  manageBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    padding: "11px 18px",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "700",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },
  controlsCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "18px 20px",
    marginBottom: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  searchOuter: {
    position: "relative",
  },
  searchForm: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
  },
  searchInputWrap: {
    position: "relative",
    flex: 1,
    display: "flex",
    alignItems: "center",
  },
  searchIcon: {
    position: "absolute",
    left: "14px",
    color: "#3D6DA3",
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    padding: "12px 38px 12px 42px",
    border: "1.5px solid #C6D6EC",
    borderRadius: "11px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "14.5px",
    boxSizing: "border-box",
  },
  clearBtn: {
    position: "absolute",
    right: "10px",
    border: "none",
    background: "#e2e8f0",
    color: "#1A3E6C",
    width: "26px",
    height: "26px",
    borderRadius: "50%",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  },
  searchSubmitBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "12px 18px",
    borderRadius: "11px",
    border: "none",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  suggestionsDropdown: {
    position: "absolute",
    top: "calc(100% + 6px)",
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "12px",
    boxShadow: "0 14px 32px rgba(26, 62, 108, 0.16)",
    zIndex: 50,
    overflow: "hidden",
  },
  suggestionStatus: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 16px",
    fontSize: "13.5px",
    color: "#475569",
  },
  suggestionItem: {
    width: "100%",
    border: "none",
    borderBottom: "1px solid #f1f5f9",
    backgroundColor: "#ffffff",
    padding: "11px 16px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    textAlign: "left",
    cursor: "pointer",
    color: "#1A3E6C",
    fontSize: "14px",
  },
  suggestionItemActive: {
    backgroundColor: "#F9F3EB",
  },
  suggestionTitle: {
    flex: 1,
    fontWeight: "600",
  },
  suggestionCat: {
    fontSize: "11.5px",
    fontWeight: "700",
    color: "#3D6DA3",
    backgroundColor: "#f1f5f9",
    padding: "2px 8px",
    borderRadius: "999px",
    whiteSpace: "nowrap",
  },
  categoryRow: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  categoryPill: {
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    padding: "6px 14px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
  },
  categoryPillActive: {
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    borderColor: "#1A3E6C",
  },
  activeQueryBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    backgroundColor: "#F9F3EB",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    padding: "10px 14px",
    fontSize: "13.5px",
    color: "#1A3E6C",
  },
  resetSearchBtn: {
    border: "1px solid #1A3E6C",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    padding: "5px 12px",
    borderRadius: "8px",
    fontSize: "12.5px",
    fontWeight: "700",
    cursor: "pointer",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "46px 24px",
    textAlign: "center",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "16px",
    padding: "36px 24px",
    textAlign: "center",
    color: "#991b1b",
  },
  retryBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "10px 18px",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    border: "none",
    borderRadius: "10px",
    fontWeight: "700",
    cursor: "pointer",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "22px 24px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  pinnedCard: {
    borderColor: "#3D6DA3",
    borderWidth: "1.5px",
    boxShadow: "0 6px 20px rgba(26, 62, 108, 0.08)",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  badgesRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  pinnedBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    backgroundColor: "#fef3c7",
    color: "#92400e",
    border: "1px solid #fde68a",
    padding: "3px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },
  categoryBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    backgroundColor: "#f1f5f9",
    color: "#3D6DA3",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },
  metaGroup: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    flexWrap: "wrap",
    fontSize: "12.5px",
    color: "#64748b",
    fontWeight: "600",
  },
  metaItem: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "21px",
    fontWeight: "800",
    color: "#1A3E6C",
    lineHeight: 1.35,
  },
  cardContent: {
    margin: 0,
    fontSize: "15px",
    color: "#334155",
    lineHeight: 1.65,
    whiteSpace: "pre-wrap",
  },
  imageWrap: {
    marginTop: "6px",
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "12px",
  },
  cardImage: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "420px",
    objectFit: "contain",
    borderRadius: "8px",
    marginBottom: "8px",
  },
  openImageLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "13px",
    fontWeight: "700",
    color: "#1A3E6C",
    textDecoration: "none",
  },
  scrollFooter: {
    marginTop: "24px",
    padding: "16px",
    textAlign: "center",
  },
  loadingMoreRow: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    color: "#1A3E6C",
    fontWeight: "700",
    fontSize: "14px",
  },
  loadMoreBtn: {
    padding: "10px 20px",
    borderRadius: "10px",
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    fontWeight: "700",
    fontSize: "13.5px",
    cursor: "pointer",
  },
  endText: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "600",
  },
};
