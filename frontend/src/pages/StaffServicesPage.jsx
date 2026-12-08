import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Pagination from "../components/Pagination";
import YouTubeSearchBox from "../components/YouTubeSearchBox";
import { getServiceId } from "../context/CartCtx";
import { serviceCatalogService } from "../services/serviceCatalogService";
import "./StaffServicesPage.css";

const PAGE_SIZE = 6;

const DEFAULT_CATEGORIES = [
  "Academic Services",
  "Student Affairs",
  "ID Services",
  "Registrar",
  "Maintenance",
  "IT & Support",
  "University Store",
];

const INITIAL_FORM = {
  title: "",
  category: "",
  department: "",
  processingTime: "",
  fee: "0",
  keywords: "",
  description: "",
  status: "draft",
  popular: false,
};

export default function StaffServicesPage() {
  const formRef = useRef(null);
  const toolbarRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const editParamId = searchParams.get("edit");

  const [services, setServices] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, draft: 0 });
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingServiceSnapshot, setEditingServiceSnapshot] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const handleRetry = () => {
    setReloadTick((prev) => prev + 1);
  };

  useEffect(() => {
    let cancelled = false;
    const loadPage = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await serviceCatalogService.getManageServices({
          page,
          limit: PAGE_SIZE,
          q: activeQuery,
          status: statusFilter,
        });
        if (cancelled) return;

        const data = Array.isArray(response?.data) ? response.data : [];
        const cats = Array.isArray(response?.categories)
          ? response.categories
          : [];
        const serverStats = response?.stats || {
          total: Number(response?.total ?? data.length),
          active: data.filter((s) => s.status !== "draft").length,
          draft: data.filter((s) => s.status === "draft").length,
        };
        const nextTotal = Number(response?.total ?? data.length);
        const nextTotalPages = Math.max(1, Number(response?.totalPages) || 1);
        const safePage = Number(response?.page) || page;

        setServices(data);
        setServerCategories(cats);
        setStats(serverStats);
        setTotalCount(nextTotal);
        setTotalPages(nextTotalPages);
        if (safePage !== page) {
          setPage(safePage);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message ||
              "Failed to load services. Please check your connection and permissions.",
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
  }, [page, activeQuery, statusFilter, reloadTick]);

  // Open edit form automatically when ?edit=<id> is provided (even if item is on another page)
  useEffect(() => {
    if (!editParamId) return undefined;

    let cancelled = false;
    const loadEditTarget = async () => {
      try {
        const response =
          await serviceCatalogService.getManageServiceById(editParamId);
        const target = response?.data;
        if (!cancelled && target) {
          setEditingId(editParamId);
          setEditingServiceSnapshot(target);
          setFormData({
            title: target.title || "",
            category: target.category || "",
            department: target.department || "",
            processingTime: target.processingTime || "",
            fee: String(target.fee ?? 0),
            keywords: Array.isArray(target.keywords)
              ? target.keywords.join(", ")
              : "",
            description: target.description || "",
            status: target.status || "active",
            popular: Boolean(target.popular),
          });
          setFormErrors({});
          setIsFormOpen(true);
        }
      } catch {
        // Ignore invalid/non-existent ?edit param
      }
    };

    loadEditTarget();
    return () => {
      cancelled = true;
    };
  }, [editParamId]);

  const categoryOptions = useMemo(() => {
    const merged = new Set(DEFAULT_CATEGORIES);
    serverCategories.forEach((cat) => {
      if (cat) merged.add(cat);
    });
    services.forEach((srv) => {
      if (srv.category) merged.add(srv.category);
    });
    return Array.from(merged);
  }, [serverCategories, services]);

  const editingService = useMemo(
    () =>
      editingId
        ? services.find((item) => getServiceId(item) === editingId) ||
          editingServiceSnapshot
        : null,
    [services, editingId, editingServiceSnapshot],
  );
  const editingFieldsCount = Array.isArray(editingService?.formFields)
    ? editingService.formFields.length
    : 0;
  const canEditStatusActive = editingFieldsCount > 0;

  const fetchManageSuggestions = useCallback(
    async (trimmedQuery) => {
      const response = await serviceCatalogService.getManageServiceSuggestions({
        q: trimmedQuery,
        status: statusFilter,
        limit: 8,
      });
      return Array.isArray(response?.suggestions) ? response.suggestions : [];
    },
    [statusFilter],
  );

  const executeBackendSearch = (queryToRun) => {
    const clean = String(queryToRun || "").trim();
    setInputValue(clean);
    setActiveQuery(clean);
    setPage(1);
  };

  const handleClearSearch = () => {
    setInputValue("");
    setActiveQuery("");
    setPage(1);
  };

  const handleStatusTabChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validateForm = () => {
    const errors = {};
    const title = formData.title.trim();
    const category = formData.category.trim();
    const description = formData.description.trim();
    const feeNum = formData.fee === "" ? 0 : Number(formData.fee);

    if (!title || title.length < 3) {
      errors.title = "Title must be at least 3 characters.";
    }
    if (!category) {
      errors.category = "Category is required.";
    }
    if (!description || description.length < 10) {
      errors.description = "Description must be at least 10 characters.";
    }
    if (Number.isNaN(feeNum) || feeNum < 0) {
      errors.fee = "Fee must be 0 or a positive number.";
    }

    return errors;
  };

  const openCreateForm = () => {
    setEditingId(null);
    setEditingServiceSnapshot(null);
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setIsFormOpen(true);
    setFeedback({ type: "", text: "" });
  };

  const openEditForm = (service) => {
    const id = getServiceId(service);
    setEditingId(id);
    setEditingServiceSnapshot(service);
    setFormData({
      title: service.title || "",
      category: service.category || "",
      department: service.department || "",
      processingTime: service.processingTime || "",
      fee: String(service.fee ?? 0),
      keywords: Array.isArray(service.keywords)
        ? service.keywords.join(", ")
        : "",
      description: service.description || "",
      status: service.status || "active",
      popular: Boolean(service.popular),
    });
    setFormErrors({});
    setIsFormOpen(true);
    setFeedback({ type: "", text: "" });
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setEditingServiceSnapshot(null);
    setFormData(INITIAL_FORM);
    setFormErrors({});
    if (searchParams.has("edit")) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("edit");
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    setFormData((prev) => ({ ...prev, [name]: nextValue }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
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
      department: formData.department.trim(),
      processingTime: formData.processingTime.trim(),
      fee: formData.fee === "" ? 0 : Number(formData.fee),
      keywords: formData.keywords,
      description: formData.description.trim(),
      status: canEditStatusActive ? formData.status : "draft",
      popular: formData.popular,
    };

    try {
      if (editingId) {
        const res = await serviceCatalogService.updateService(
          editingId,
          payload,
        );
        const updated = res.data;
        setFeedback({
          type: "success",
          text: `"${updated.title}" has been updated.`,
        });
      } else {
        const res = await serviceCatalogService.createService(payload);
        const created = res.data;
        setPage(1);
        setFeedback({
          type: "success",
          text: `"${created.title}" has been added to the catalog.`,
        });
      }
      closeForm();
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.data?.errors) {
        setFormErrors(err.response.data.errors);
      }
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to save service.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (service) => {
    const id = getServiceId(service);
    const nextStatus = service.status === "draft" ? "active" : "draft";
    setBusyId(id);
    setFeedback({ type: "", text: "" });

    try {
      const res = await serviceCatalogService.updateServiceStatus(
        id,
        nextStatus,
      );
      const updated = res.data;
      setFeedback({
        type: "success",
        text:
          nextStatus === "draft"
            ? `"${updated.title}" moved to Draft (hidden from students).`
            : `"${updated.title}" is now Active and visible to students.`,
      });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update service status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (service) => {
    const id = getServiceId(service);
    setBusyId(id);
    setFeedback({ type: "", text: "" });

    try {
      await serviceCatalogService.deleteService(id);
      setConfirmDeleteId(null);
      if (editingId === id) closeForm();
      setFeedback({
        type: "success",
        text: `"${service.title}" has been deleted.`,
      });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete service.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="staff-services-page">
      {/* Header Banner */}
      <header className="staff-hero">
        <div>
          <span className="staff-hero-eyebrow">Staff Workspace</span>
          <h1>Manage University Services</h1>
          <p>
            Shared service catalog for all staff members. Add new services,
            update details, delete entries, or set services to Draft to make
            them temporarily unavailable to students.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link
            to="/staff/services/new"
            className="staff-add-btn"
            style={{ textDecoration: "none" }}
          >
            <SlidersHorizontal size={17} />
            <span>Create Service &amp; Fields</span>
          </Link>
          <button
            type="button"
            className="staff-add-btn"
            onClick={openCreateForm}
          >
            <Plus size={18} />
            <span>Quick Add Service</span>
          </button>
        </div>
      </header>

      {/* Stats */}
      <div className="staff-stats-grid">
        <div className="staff-stat-card">
          <span className="staff-stat-label">Total Services</span>
          <span className="staff-stat-value">{stats.total}</span>
        </div>
        <div className="staff-stat-card">
          <span className="staff-stat-label">Active (Available)</span>
          <span className="staff-stat-value active">{stats.active}</span>
        </div>
        <div className="staff-stat-card">
          <span className="staff-stat-label">Draft (Unavailable)</span>
          <span className="staff-stat-value draft">{stats.draft}</span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div className={`staff-banner ${feedback.type}`} role="status">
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
            className="staff-banner-close"
            onClick={() => setFeedback({ type: "", text: "" })}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Create / Edit Service Form */}
      {isFormOpen && (
        <form
          ref={formRef}
          className="staff-form-card"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="staff-form-header">
            <h2>{editingId ? "Edit Service" : "Add New Service"}</h2>
            <button
              type="button"
              className="staff-secondary-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>

          <div className="staff-form-grid">
            <div className="staff-field">
              <label htmlFor="srv-title">Service Name *</label>
              <input
                id="srv-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleFieldChange}
                placeholder="e.g., Official Academic Transcript"
              />
              {formErrors.title && (
                <span className="staff-field-error">{formErrors.title}</span>
              )}
            </div>

            <div className="staff-field">
              <label htmlFor="srv-category">Category *</label>
              <input
                id="srv-category"
                name="category"
                type="text"
                list="staff-category-list"
                value={formData.category}
                onChange={handleFieldChange}
                placeholder="e.g., Academic Services"
              />
              <datalist id="staff-category-list">
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {formErrors.category && (
                <span className="staff-field-error">{formErrors.category}</span>
              )}
            </div>

            <div className="staff-field">
              <label htmlFor="srv-department">Department / Office</label>
              <input
                id="srv-department"
                name="department"
                type="text"
                value={formData.department}
                onChange={handleFieldChange}
                placeholder="e.g., Office of the Registrar"
              />
            </div>

            <div className="staff-field">
              <label htmlFor="srv-processing">Processing Time</label>
              <input
                id="srv-processing"
                name="processingTime"
                type="text"
                value={formData.processingTime}
                onChange={handleFieldChange}
                placeholder="e.g., 2-3 business days"
              />
            </div>

            <div className="staff-field">
              <label htmlFor="srv-fee">Fee (EGP)</label>
              <input
                id="srv-fee"
                name="fee"
                type="number"
                min="0"
                step="0.01"
                value={formData.fee}
                onChange={handleFieldChange}
              />
              {formErrors.fee && (
                <span className="staff-field-error">{formErrors.fee}</span>
              )}
            </div>

            <div className="staff-field">
              <label htmlFor="srv-status">Availability Status</label>
              <select
                id="srv-status"
                name="status"
                value={canEditStatusActive ? formData.status : "draft"}
                onChange={handleFieldChange}
              >
                <option value="active" disabled={!canEditStatusActive}>
                  Active (Visible to students)
                </option>
                <option value="draft">Draft (Hidden / Unavailable)</option>
              </select>
              {!canEditStatusActive && (
                <span
                  style={{
                    fontSize: "12px",
                    color: "#92400e",
                    fontWeight: 600,
                  }}
                >
                  Services without fields remain Draft. Add at least 1 field in
                  Form Fields to publish.
                </span>
              )}
            </div>

            <div className="staff-field full-width">
              <label htmlFor="srv-keywords">
                Search Keywords (comma-separated)
              </label>
              <input
                id="srv-keywords"
                name="keywords"
                type="text"
                value={formData.keywords}
                onChange={handleFieldChange}
                placeholder="e.g., transcript, grades, gpa, marksheet"
              />
            </div>

            <div className="staff-field full-width">
              <label htmlFor="srv-description">Description *</label>
              <textarea
                id="srv-description"
                name="description"
                value={formData.description}
                onChange={handleFieldChange}
                placeholder="Describe what this service provides and who can request it..."
              />
              {formErrors.description && (
                <span className="staff-field-error">
                  {formErrors.description}
                </span>
              )}
            </div>

            <div className="staff-field full-width">
              <div className="staff-checkbox-row">
                <input
                  id="srv-popular"
                  name="popular"
                  type="checkbox"
                  checked={formData.popular}
                  onChange={handleFieldChange}
                />
                <label htmlFor="srv-popular">
                  Highlight as Popular Service
                </label>
              </div>
            </div>
          </div>

          <div className="staff-form-actions">
            <button
              type="button"
              className="staff-secondary-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="staff-primary-btn"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Service"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter Toolbar */}
      <div ref={toolbarRef} className="staff-toolbar">
        <div className="staff-toolbar-top">
          <div className="staff-search-wrap">
            <YouTubeSearchBox
              value={inputValue}
              onValueChange={setInputValue}
              onSubmitSearch={executeBackendSearch}
              onClear={handleClearSearch}
              fetchSuggestions={fetchManageSuggestions}
              placeholder="Search services by title or close keywords..."
              ariaLabel="Search managed services"
              compact
              emptyHint="Press Enter to search full details."
              renderSuggestionMeta={(sug) => (
                <span className="yt-suggestion-meta">
                  <span
                    className={`yt-suggestion-status-badge ${
                      sug.status === "draft" ? "draft" : "active"
                    }`}
                  >
                    {sug.status === "draft" ? "Draft" : "Active"}
                  </span>
                  {sug.category && (
                    <span className="yt-suggestion-cat">{sug.category}</span>
                  )}
                </span>
              )}
            />
          </div>

          <div className="staff-status-tabs" role="group" aria-label="Status">
            {[
              { id: "all", label: `All (${stats.total})` },
              { id: "active", label: `Active (${stats.active})` },
              { id: "draft", label: `Draft (${stats.draft})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`staff-status-tab ${
                  statusFilter === tab.id ? "active" : ""
                }`}
                onClick={() => handleStatusTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeQuery.trim() && (
          <div className="staff-active-query-bar">
            <span>
              Showing database results for:{" "}
              <strong>&ldquo;{activeQuery.trim()}&rdquo;</strong> ({totalCount}{" "}
              {totalCount === 1 ? "result" : "results"})
            </span>
            <button
              type="button"
              className="staff-reset-query-btn"
              onClick={handleClearSearch}
            >
              Back to All Services
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="staff-empty-card" role="status">
          <Loader2
            size={26}
            style={{ animation: "services-spin 0.9s linear infinite" }}
          />
          <p style={{ marginTop: "10px" }}>Loading shared services catalog...</p>
        </div>
      ) : loadError ? (
        <div className="staff-empty-card" role="alert">
          <h2>Unable to load services</h2>
          <p>{loadError}</p>
          <button
            type="button"
            className="staff-primary-btn"
            onClick={handleRetry}
          >
            Retry
          </button>
        </div>
      ) : services.length === 0 ? (
        <div className="staff-empty-card" role="status">
          <h2>No Results Found</h2>
          <p>
            {stats.total === 0
              ? "There are no services in the database yet. Click Add New Service to create the first one."
              : "No services match the current search or status filter."}
          </p>
          {stats.total === 0 ? (
            <button
              type="button"
              className="staff-primary-btn"
              onClick={openCreateForm}
            >
              Add First Service
            </button>
          ) : (
            <button
              type="button"
              className="staff-secondary-btn"
              onClick={() => {
                setInputValue("");
                setActiveQuery("");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="staff-list">
            {services.map((service) => {
              const id = getServiceId(service);
              const isDraft = service.status === "draft";
              const fieldsCount = Array.isArray(service.formFields)
                ? service.formFields.length
                : 0;
              const cannotPublish = isDraft && fieldsCount === 0;
              const fee = Number(service.fee) || 0;
              const isBusy = busyId === id;
              const isConfirmingDelete = confirmDeleteId === id;

              return (
                <article
                  key={id}
                  className={`staff-service-card ${isDraft ? "is-draft" : ""}`}
                >
                  <div className="staff-card-top">
                    <div className="staff-card-badges">
                      <span
                        className={`status-pill ${isDraft ? "draft" : "active"}`}
                      >
                        {isDraft ? "Draft (Unavailable)" : "Active (Available)"}
                      </span>
                      <span className="staff-category-pill">
                        {service.category}
                      </span>
                      {service.popular && (
                        <span className="staff-category-pill">Popular</span>
                      )}
                    </div>

                    <span className="staff-fee-text">
                      {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                    </span>
                  </div>

                  <h3 className="staff-card-title">{service.title}</h3>

                  {(service.department || service.processingTime) && (
                    <div className="staff-card-meta">
                      {[service.department, service.processingTime]
                        .filter(Boolean)
                        .join(" • ")}
                    </div>
                  )}

                  <p className="staff-card-desc">{service.description}</p>

                  {Array.isArray(service.keywords) &&
                    service.keywords.length > 0 && (
                      <div className="staff-keywords-wrap">
                        {service.keywords.map((kw) => (
                          <span key={kw} className="staff-keyword-chip">
                            #{kw}
                          </span>
                        ))}
                      </div>
                    )}

                  <div className="staff-card-actions">
                    <Link
                      to={`/staff/services/${id}/builder`}
                      className="staff-action-btn"
                      style={{ textDecoration: "none" }}
                    >
                      <FileText size={14} />
                      <span>
                        Form Fields (
                        {Array.isArray(service.formFields)
                          ? service.formFields.length
                          : 0}
                        )
                      </span>
                    </Link>

                    <button
                      type="button"
                      className="staff-action-btn"
                      disabled={isBusy}
                      onClick={() => openEditForm(service)}
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      className={`staff-action-btn ${
                        isDraft ? "publish-toggle" : "draft-toggle"
                      }`}
                      disabled={isBusy || cannotPublish}
                      title={
                        cannotPublish
                          ? "Add at least one field in Form Fields before publishing"
                          : undefined
                      }
                      onClick={() => handleToggleStatus(service)}
                    >
                      {isDraft ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>
                        {isDraft
                          ? cannotPublish
                            ? "Publish (Needs Fields)"
                            : "Publish (Active)"
                          : "Set as Draft"}
                      </span>
                    </button>

                    {!isConfirmingDelete ? (
                      <button
                        type="button"
                        className="staff-action-btn danger"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(id)}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="staff-action-btn danger-solid"
                          disabled={isBusy}
                          onClick={() => handleDelete(service)}
                        >
                          {isBusy ? "Deleting..." : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          className="staff-action-btn"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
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
    </section>
  );
}