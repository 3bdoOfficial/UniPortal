import { ChevronLeft, ChevronRight } from "lucide-react";
import "./Pagination.css";

const getVisiblePages = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    pages.push("ellipsis-left");
  }

  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }

  if (right < totalPages - 1) {
    pages.push("ellipsis-right");
  }

  pages.push(totalPages);
  return pages;
};

/**
 * Reusable page-numbered pagination bar with Previous / Next controls and ellipsis truncation.
 */
export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize = 6,
  onPageChange,
  itemLabel = "services",
}) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems > 0 ? (safePage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(safePage * pageSize, totalItems);
  const visiblePages = getVisiblePages(safePage, totalPages);

  return (
    <nav className="uni-pagination" aria-label={`${itemLabel} pagination`}>
      <span className="uni-pagination-summary">
        Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
        {typeof totalItems === "number" && totalItems > 0 ? (
          <>
            {" "}
            &bull; Showing {startItem}&ndash;{endItem} of {totalItems}{" "}
            {itemLabel}
          </>
        ) : null}
      </span>

      <div className="uni-pagination-controls">
        <button
          type="button"
          className="uni-page-btn uni-page-nav"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="uni-page-numbers">
          {visiblePages.map((entry) =>
            typeof entry === "number" ? (
              <button
                key={entry}
                type="button"
                className={`uni-page-btn ${entry === safePage ? "active" : ""}`}
                onClick={() => {
                  if (entry !== safePage) onPageChange(entry);
                }}
                aria-current={entry === safePage ? "page" : undefined}
              >
                {entry}
              </button>
            ) : (
              <span key={entry} className="uni-page-ellipsis" aria-hidden="true">
                ...
              </span>
            ),
          )}
        </div>

        <button
          type="button"
          className="uni-page-btn uni-page-nav"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
