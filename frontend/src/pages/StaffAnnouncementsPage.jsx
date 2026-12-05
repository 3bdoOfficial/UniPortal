import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { announcementService } from "../services/announcementService";
import { resolveImageUrl } from "../utils/imageUrl";

const DEFAULT_CATEGORIES = [
  "University Announcement",
  "Academic Affairs",
  "Student Affairs",
  "Examinations",
  "Campus Events",
  "IT & Systems",
];

const INITIAL_FORM = {
  title: "",
  category: "University Announcement",
  content: "",
  pinned: false,
};

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

export default function StaffAnnouncementsPage() {
  const formRef = useRef(null);
  const fileInputRef = useRef(null);

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const localPreviewUrl = useMemo(
    () =>
      selectedImage instanceof File ? URL.createObjectURL(selectedImage) : "",
    [selectedImage],
  );

  useEffect(() => {
    if (!localPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(localPreviewUrl);
  }, [localPreviewUrl]);

  const fetchAnnouncements = useCallback(async () => {
    const res = await announcementService.getAnnouncements();
    return Array.isArray(res?.data) ? res.data : [];
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initLoad = async () => {
      try {
        const data = await fetchAnnouncements();
        if (!cancelled) {
          setAnnouncements(data);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message ||
              "Failed to load announcements from server.",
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
  }, [fetchAnnouncements]);

  const handleRetry = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchAnnouncements();
      setAnnouncements(data);
    } catch (err) {
      setLoadError(
        err.response?.data?.message ||
          "Failed to load announcements from server.",
      );
    } finally {
      setLoading(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const merged = new Set(DEFAULT_CATEGORIES);
    announcements.forEach((item) => {
      if (item.category) merged.add(item.category);
    });
    return Array.from(merged);
  }, [announcements]);

  const filterCategories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(announcements.map((item) => item.category).filter(Boolean)),
      ),
    ],
    [announcements],
  );

  const stats = useMemo(
    () => ({
      total: announcements.length,
      pinned: announcements.filter((a) => a.pinned).length,
      withImages: announcements.filter((a) => Boolean(a.imageUrl)).length,
    }),
    [announcements],
  );

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [item.title, item.content, item.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [announcements, categoryFilter, searchQuery]);

  const resetImageState = () => {
    setSelectedImage(null);
    setExistingImageUrl("");
    setRemoveExistingImage(false);
    setImageError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormErrors({});
    resetImageState();
    setIsFormOpen(true);
    setFeedback({ type: "", text: "" });
  };

  const openEditForm = (item) => {
    setEditingId(item._id);
    setFormData({
      title: item.title || "",
      category: item.category || "University Announcement",
      content: item.content || "",
      pinned: Boolean(item.pinned),
    });
    setFormErrors({});
    setSelectedImage(null);
    setExistingImageUrl(item.imageUrl || "");
    setRemoveExistingImage(false);
    setImageError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setIsFormOpen(true);
    setFeedback({ type: "", text: "" });
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormErrors({});
    resetImageState();
  };

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setImageError("Please select a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setRemoveExistingImage(false);
    setImageError("");
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImageError("");
    if (existingImageUrl) {
      setRemoveExistingImage(true);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validateForm = () => {
    const errors = {};
    const title = formData.title.trim();
    const category = formData.category.trim();
    const content = formData.content.trim();

    if (!title || title.length < 3) {
      errors.title = "Title must be at least 3 characters.";
    }
    if (!category) {
      errors.category = "Category is required.";
    }
    if (!content || content.length < 10) {
      errors.content = "Content must be at least 10 characters.";
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    const payload = {
      title: formData.title.trim(),
      category: formData.category.trim(),
      content: formData.content.trim(),
      pinned: formData.pinned,
      image: selectedImage,
      removeImage: removeExistingImage,
    };

    try {
      if (editingId) {
        const res = await announcementService.updateAnnouncement(
          editingId,
          payload,
        );
        const updated = res.data;
        setAnnouncements((prev) => {
          const next = prev.map((item) =>
            item._id === editingId ? updated : item,
          );
          return next.sort(
            (a, b) =>
              Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
              new Date(b.createdAt) - new Date(a.createdAt),
          );
        });
        setFeedback({
          type: "success",
          text: `"${updated.title}" has been updated.`,
        });
      } else {
        const res = await announcementService.createAnnouncement(payload);
        const created = res.data;
        setAnnouncements((prev) =>
          [created, ...prev].sort(
            (a, b) =>
              Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
              new Date(b.createdAt) - new Date(a.createdAt),
          ),
        );
        setFeedback({
          type: "success",
          text: `"${created.title}" has been published.`,
        });
      }
      closeForm();
    } catch (err) {
      if (err.response?.data?.errors) {
        setFormErrors(err.response.data.errors);
      }
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to save announcement.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    setBusyId(item._id);
    setFeedback({ type: "", text: "" });
    try {
      await announcementService.deleteAnnouncement(item._id);
      setAnnouncements((prev) => prev.filter((a) => a._id !== item._id));
      setConfirmDeleteId(null);
      if (editingId === item._id) closeForm();
      setFeedback({
        type: "success",
        text: `"${item.title}" has been deleted.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete announcement.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const activePreviewSrc =
    localPreviewUrl ||
    (!removeExistingImage && existingImageUrl
      ? resolveImageUrl(existingImageUrl)
      : "");

  return (
    <section style={styles.page}>
      <header style={styles.hero}>
        <div>
          <span style={styles.heroEyebrow}>Staff Workspace</span>
          <h1 style={styles.heroTitle}>Manage Announcements</h1>
          <p style={styles.heroSubtitle}>
            Publish, edit, pin, or remove university announcements. Uploaded
            images are displayed on the full Announcements page while keeping
            Home concise.
          </p>
        </div>

        <div style={styles.heroActions}>
          <Link to="/announcements" style={styles.heroSecondaryBtn}>
            <Eye size={16} />
            <span>View Public Page</span>
          </Link>

          <button type="button" onClick={openCreateForm} style={styles.addBtn}>
            <Plus size={18} />
            <span>Add Announcement</span>
          </button>
        </div>
      </header>

      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Total Announcements</span>
          <span style={styles.statVal}>{stats.total}</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Pinned</span>
          <span style={{ ...styles.statVal, color: "#b45309" }}>
            {stats.pinned}
          </span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>With Images</span>
          <span style={{ ...styles.statVal, color: "#047857" }}>
            {stats.withImages}
          </span>
        </div>
      </div>

      {feedback.text && (
        <div
          style={{
            ...styles.banner,
            ...(feedback.type === "success"
              ? styles.bannerSuccess
              : styles.bannerError),
          }}
          role="status"
        >
          <span>
            {feedback.type === "success" && (
              <CheckCircle2
                size={16}
                style={{ marginRight: "8px", verticalAlign: "-3px" }}
              />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            style={styles.bannerClose}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {isFormOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          style={styles.formCard}
        >
          <div style={styles.formHeader}>
            <h2 style={styles.formTitle}>
              {editingId ? "Edit Announcement" : "Create New Announcement"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              style={styles.secondaryBtn}
            >
              Cancel
            </button>
          </div>

          <div style={styles.formGrid}>
            <div style={styles.fieldGroup}>
              <label htmlFor="ann-title" style={styles.label}>
                Title *
              </label>
              <input
                id="ann-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleFieldChange}
                placeholder="e.g., Midterm Exam Schedule Released"
                style={styles.input}
              />
              {formErrors.title && (
                <span style={styles.errorText}>{formErrors.title}</span>
              )}
            </div>

            <div style={styles.fieldGroup}>
              <label htmlFor="ann-category" style={styles.label}>
                Category / Issuing Office *
              </label>
              <input
                id="ann-category"
                name="category"
                type="text"
                list="announcement-category-list"
                value={formData.category}
                onChange={handleFieldChange}
                placeholder="e.g., Academic Affairs"
                style={styles.input}
              />
              <datalist id="announcement-category-list">
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {formErrors.category && (
                <span style={styles.errorText}>{formErrors.category}</span>
              )}
            </div>

            <div style={{ ...styles.fieldGroup, gridColumn: "1 / -1" }}>
              <label htmlFor="ann-content" style={styles.label}>
                Announcement Content *
              </label>
              <textarea
                id="ann-content"
                name="content"
                rows={4}
                value={formData.content}
                onChange={handleFieldChange}
                placeholder="Write the full announcement details for students..."
                style={{ ...styles.input, resize: "vertical" }}
              />
              {formErrors.content && (
                <span style={styles.errorText}>{formErrors.content}</span>
              )}
            </div>

            <div style={{ ...styles.fieldGroup, gridColumn: "1 / -1" }}>
              <label style={styles.label}>
                Announcement Image (Optional — shown on full Announcements page)
              </label>

              <div style={styles.uploadBox}>
                {activePreviewSrc && (
                  <img
                    src={activePreviewSrc}
                    alt="Announcement preview"
                    style={styles.previewImg}
                  />
                )}

                <div style={styles.uploadActions}>
                  <label htmlFor="ann-image" style={styles.uploadBtn}>
                    <FileUp size={15} />
                    <span>
                      {activePreviewSrc ? "Change Image" : "Upload Image"}
                    </span>
                  </label>

                  {activePreviewSrc && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      style={styles.removeImgBtn}
                    >
                      Remove Image
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  id="ann-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                />

                <div style={styles.uploadHint}>
                  Allowed formats: JPG, PNG, WEBP (Max 5 MB)
                </div>

                {imageError && (
                  <span style={styles.errorText}>{imageError}</span>
                )}
              </div>
            </div>

            <div style={{ ...styles.fieldGroup, gridColumn: "1 / -1" }}>
              <label style={styles.checkboxRow}>
                <input
                  name="pinned"
                  type="checkbox"
                  checked={formData.pinned}
                  onChange={handleFieldChange}
                  style={{ width: "17px", height: "17px" }}
                />
                <span>Pin this announcement to the top</span>
              </label>
            </div>
          </div>

          <div style={styles.formActions}>
            <button
              type="button"
              onClick={closeForm}
              style={styles.secondaryBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={styles.primaryBtn}
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Publish Announcement"}
            </button>
          </div>
        </form>
      )}

      <div style={styles.toolbar}>
        <div style={styles.searchWrap}>
          <Search size={17} style={styles.searchIcon} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements by title or content..."
            aria-label="Filter announcements"
            style={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={styles.clearSearchBtn}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div style={styles.filterPills}>
          {filterCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                ...styles.filterPill,
                ...(categoryFilter === cat ? styles.filterPillActive : {}),
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={styles.stateCard}>
          <Loader2
            size={28}
            style={{ animation: "services-spin 0.9s linear infinite" }}
          />
          <p style={{ marginTop: "10px" }}>Loading announcements...</p>
        </div>
      ) : loadError ? (
        <div style={styles.stateCard}>
          <h2 style={{ color: "#991b1b" }}>Unable to load announcements</h2>
          <p>{loadError}</p>
          <button type="button" onClick={handleRetry} style={styles.primaryBtn}>
            Retry
          </button>
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div style={styles.stateCard}>
          <h2>No Announcements Found</h2>
          <p style={{ color: "#475569" }}>
            {announcements.length === 0
              ? "No announcements published yet. Click Add Announcement to post the first one."
              : "No announcements match the current search or category."}
          </p>
          {announcements.length === 0 && (
            <button
              type="button"
              onClick={openCreateForm}
              style={styles.primaryBtn}
            >
              Add First Announcement
            </button>
          )}
        </div>
      ) : (
        <div style={styles.list}>
          {filteredAnnouncements.map((item) => {
            const imgSrc = resolveImageUrl(item.imageUrl);
            const isBusy = busyId === item._id;
            const isConfirming = confirmDeleteId === item._id;

            return (
              <article key={item._id} style={styles.card}>
                <div style={styles.cardTop}>
                  <div style={styles.badgesRow}>
                    {item.pinned && (
                      <span style={styles.pinnedBadge}>
                        <Pin size={12} />
                        Pinned
                      </span>
                    )}
                    <span style={styles.categoryBadge}>{item.category}</span>
                    {imgSrc && (
                      <span style={styles.imageBadge}>
                        <ImageIcon size={12} />
                        Has Image
                      </span>
                    )}
                  </div>

                  <span style={styles.dateText}>
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <h3 style={styles.cardTitle}>{item.title}</h3>
                <p style={styles.cardContent}>{item.content}</p>

                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={item.title}
                    style={styles.cardThumb}
                  />
                )}

                <div style={styles.cardActions}>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditForm(item)}
                    style={styles.actionBtn}
                  >
                    <Edit3 size={14} />
                    <span>Edit</span>
                  </button>

                  {!isConfirming ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(item._id)}
                      style={styles.dangerBtn}
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(item)}
                        style={styles.dangerSolidBtn}
                      >
                        {isBusy ? "Deleting..." : "Confirm Delete"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        style={styles.actionBtn}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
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
    padding: "26px 30px",
    marginBottom: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "18px",
    flexWrap: "wrap",
  },
  heroEyebrow: {
    display: "inline-block",
    color: "#C6D6EC",
    fontSize: "12px",
    fontWeight: "700",
    letterSpacing: "1px",
    textTransform: "uppercase",
    marginBottom: "6px",
  },
  heroTitle: {
    margin: "0 0 8px",
    fontSize: "29px",
    fontWeight: "800",
    color: "#ffffff",
  },
  heroSubtitle: {
    margin: 0,
    color: "#e2ecf7",
    fontSize: "14.5px",
    lineHeight: 1.55,
    maxWidth: "600px",
  },
  heroActions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  heroSecondaryBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    backgroundColor: "rgba(255,255,255,0.14)",
    color: "#ffffff",
    border: "1px solid rgba(198,214,236,0.45)",
    padding: "11px 16px",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "700",
    fontSize: "14px",
  },
  addBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    border: "none",
    padding: "11px 18px",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "14px",
    cursor: "pointer",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "14px",
    marginBottom: "20px",
  },
  statCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  statLabel: {
    fontSize: "13px",
    fontWeight: "600",
    color: "#64748b",
  },
  statVal: {
    fontSize: "26px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  banner: {
    borderRadius: "12px",
    padding: "12px 16px",
    marginBottom: "18px",
    fontSize: "14px",
    fontWeight: "600",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  bannerSuccess: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #6ee7b7",
    color: "#065f46",
  },
  bannerError: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
  },
  bannerClose: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
  },
  formCard: {
    backgroundColor: "#ffffff",
    border: "1.5px solid #3D6DA3",
    borderRadius: "16px",
    padding: "24px",
    marginBottom: "22px",
    boxShadow: "0 8px 24px rgba(26, 62, 108, 0.08)",
  },
  formHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
    paddingBottom: "12px",
    borderBottom: "1px solid #e2e8f0",
  },
  formTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "16px",
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "13.5px",
    fontWeight: "700",
    color: "#1A3E6C",
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "14px",
    fontFamily: "inherit",
    boxSizing: "border-box",
  },
  errorText: {
    color: "#dc2626",
    fontSize: "12.5px",
    fontWeight: "600",
  },
  uploadBox: {
    border: "1.5px dashed #3D6DA3",
    borderRadius: "10px",
    padding: "12px",
    backgroundColor: "#f8fafc",
  },
  previewImg: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "220px",
    objectFit: "contain",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    marginBottom: "10px",
  },
  uploadActions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    alignItems: "center",
  },
  uploadBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 14px",
    borderRadius: "8px",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
  },
  removeImgBtn: {
    padding: "8px 13px",
    borderRadius: "8px",
    border: "1px solid #fecaca",
    backgroundColor: "#ffffff",
    color: "#dc2626",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
  },
  uploadHint: {
    marginTop: "8px",
    fontSize: "12px",
    color: "#64748b",
    fontWeight: "600",
  },
  checkboxRow: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#1A3E6C",
    cursor: "pointer",
  },
  formActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "20px",
    paddingTop: "16px",
    borderTop: "1px solid #e2e8f0",
  },
  primaryBtn: {
    padding: "10px 20px",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    border: "none",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "14px",
    cursor: "pointer",
  },
  secondaryBtn: {
    padding: "10px 18px",
    backgroundColor: "#ffffff",
    color: "#475569",
    border: "1px solid #cbd5e1",
    borderRadius: "10px",
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer",
  },
  toolbar: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "16px 18px",
    marginBottom: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  searchWrap: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  searchIcon: {
    position: "absolute",
    left: "12px",
    color: "#3D6DA3",
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    padding: "10px 36px 10px 38px",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "14px",
    boxSizing: "border-box",
  },
  clearSearchBtn: {
    position: "absolute",
    right: "10px",
    border: "none",
    background: "transparent",
    color: "#64748b",
    cursor: "pointer",
  },
  filterPills: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  filterPill: {
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
    padding: "6px 13px",
    borderRadius: "999px",
    fontSize: "12.5px",
    fontWeight: "700",
    cursor: "pointer",
  },
  filterPillActive: {
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    borderColor: "#1A3E6C",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "16px",
    padding: "40px 24px",
    textAlign: "center",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "18px 20px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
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
    backgroundColor: "#f1f5f9",
    color: "#3D6DA3",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },
  imageBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    backgroundColor: "#ecfdf5",
    color: "#047857",
    border: "1px solid #a7f3d0",
    padding: "3px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },
  dateText: {
    fontSize: "12.5px",
    color: "#64748b",
    fontWeight: "600",
  },
  cardTitle: {
    margin: 0,
    fontSize: "18px",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  cardContent: {
    margin: 0,
    fontSize: "14px",
    color: "#475569",
    lineHeight: 1.55,
    whiteSpace: "pre-wrap",
  },
  cardThumb: {
    maxWidth: "280px",
    maxHeight: "170px",
    objectFit: "contain",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#f8fafc",
  },
  cardActions: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
    paddingTop: "10px",
    borderTop: "1px solid #e2e8f0",
  },
  actionBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 13px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    border: "1px solid #C6D6EC",
    backgroundColor: "#ffffff",
    color: "#1A3E6C",
  },
  dangerBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 13px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    border: "1px solid #fecaca",
    backgroundColor: "#fef2f2",
    color: "#b91c1c",
  },
  dangerSolidBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 13px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    border: "1px solid #dc2626",
    backgroundColor: "#dc2626",
    color: "#ffffff",
  },
};
