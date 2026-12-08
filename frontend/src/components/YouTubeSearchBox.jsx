import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import "./YouTubeSearchBox.css";

/**
 * YouTube-style search input with debounced backend title suggestions,
 * keyboard navigation (ArrowUp/ArrowDown/Enter/Escape), and submit button.
 */
export default function YouTubeSearchBox({
  value,
  onValueChange,
  onSubmitSearch,
  onClear,
  fetchSuggestions,
  placeholder = "Search by title...",
  ariaLabel = "Search",
  inputRef = null,
  showShortcutHint = false,
  emptyHint = "No close title matches. Press Enter to search all details.",
  submitLabel = "Search",
  renderSuggestionMeta = null,
  compact = false,
}) {
  const containerRef = useRef(null);
  const internalInputRef = useRef(null);
  const activeInputRef = inputRef || internalInputRef;

  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  // Debounced backend title & close-title suggestions
  useEffect(() => {
    const trimmed = String(value || "").trim();
    if (!trimmed || typeof fetchSuggestions !== "function") {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const list = await fetchSuggestions(trimmed);
        if (!cancelled) {
          setSuggestions(Array.isArray(list) ? list : []);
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
  }, [value, fetchSuggestions]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
        setHighlightedIdx(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const triggerSubmit = (queryText) => {
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    onSubmitSearch(String(queryText || "").trim());
  };

  const handleClearClick = () => {
    setSuggestions([]);
    setSuggestionsLoading(false);
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    onClear();
    activeInputRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (event.key === "Enter") {
        event.preventDefault();
        triggerSubmit(value);
      } else if (event.key === "Escape") {
        setShowSuggestions(false);
        setHighlightedIdx(-1);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIdx((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIdx((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (highlightedIdx >= 0 && suggestions[highlightedIdx]) {
        triggerSubmit(suggestions[highlightedIdx].title);
      } else {
        triggerSubmit(value);
      }
    } else if (event.key === "Escape") {
      setShowSuggestions(false);
      setHighlightedIdx(-1);
    }
  };

  const trimmedValue = String(value || "").trim();

  return (
    <div
      ref={containerRef}
      className={`yt-search-outer ${compact ? "is-compact" : ""}`}
    >
      <form
        className="yt-search-form"
        onSubmit={(event) => {
          event.preventDefault();
          triggerSubmit(value);
        }}
      >
        <div className="yt-search-input-wrap">
          <Search
            size={compact ? 17 : 18}
            className="yt-search-leading-icon"
            aria-hidden="true"
          />
          <input
            ref={activeInputRef}
            type="text"
            value={value}
            onFocus={() => {
              if (trimmedValue) setShowSuggestions(true);
            }}
            onChange={(event) => {
              const nextVal = event.target.value;
              onValueChange(nextVal);
              setHighlightedIdx(-1);
              const hasText = Boolean(nextVal.trim());
              setShowSuggestions(hasText);
              if (!hasText) {
                setSuggestions([]);
                setSuggestionsLoading(false);
                onClear();
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={ariaLabel}
            autoComplete="off"
            className="yt-search-input"
          />

          <div className="yt-search-right-actions">
            {value ? (
              <button
                type="button"
                onClick={handleClearClick}
                aria-label="Clear search"
                title="Clear search"
                className="yt-search-clear-btn"
              >
                <X size={15} />
              </button>
            ) : showShortcutHint ? (
              <kbd className="yt-search-kbd" title="Press / to search">
                /
              </kbd>
            ) : null}
          </div>
        </div>

        <button type="submit" className="yt-search-submit-btn">
          <Search size={15} aria-hidden="true" />
          <span>{submitLabel}</span>
        </button>
      </form>

      {showSuggestions && trimmedValue && (
        <div className="yt-suggestions-dropdown" role="listbox">
          {suggestionsLoading ? (
            <div className="yt-suggestion-status">
              <Loader2 size={15} className="yt-suggestion-spin" />
              <span>Searching titles...</span>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="yt-suggestion-status">
              <span>
                No close title matches for &ldquo;{trimmedValue}&rdquo;.{" "}
                {emptyHint}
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
                  onClick={() => triggerSubmit(sug.title)}
                  className={`yt-suggestion-item ${
                    isHighlighted ? "is-highlighted" : ""
                  }`}
                >
                  <Search size={15} className="yt-suggestion-item-icon" />
                  <span className="yt-suggestion-title">{sug.title}</span>
                  {typeof renderSuggestionMeta === "function" ? (
                    renderSuggestionMeta(sug)
                  ) : sug.category ? (
                    <span className="yt-suggestion-cat">{sug.category}</span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
