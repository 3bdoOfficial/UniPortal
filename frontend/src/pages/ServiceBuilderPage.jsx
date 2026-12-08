import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Eye,
  FileUp,
  ListChecks,
  Loader2,
  Plus,
  Save,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { serviceCatalogService } from "../services/serviceCatalogService";
import "./ServiceBuilderPage.css";

const DEFAULT_CATEGORIES = [
  "Academic Services",
  "Student Affairs",
  "ID Services",
  "Registrar",
  "Maintenance",
  "IT & Support",
  "University Store",
];

const FILE_FORMAT_OPTIONS = ["jpg", "jpeg", "png", "webp"];

const FIELD_TYPE_META = {
  text: { label: "Text Input", icon: Type },
  textarea: { label: "Long Text", icon: AlignLeft },
  file: { label: "Image Upload", icon: FileUp },
  select: { label: "Selection Choice", icon: ListChecks },
};

const QUICK_PRESETS = [
  {
    name: "+ National ID Photo",
    field: {
      label: "National ID Card Photo",
      type: "file",
      required: true,
      placeholder: "",
      helpText: "Upload a clear photo of your National ID (JPG, PNG, or WEBP).",
      options: [],
      acceptedFileTypes: ["jpg", "png", "webp"],
    },
  },
  {
    name: "+ Full Arabic Name",
    field: {
      label: "Full Name (as on National ID)",
      type: "text",
      required: true,
      placeholder: "Enter your full official name",
      helpText: "Must match your official university and national ID records.",
      options: [],
      acceptedFileTypes: [],
    },
  },
  {
    name: "+ Delivery Method",
    field: {
      label: "Document Delivery Method",
      type: "select",
      required: true,
      placeholder: "Choose delivery option",
      helpText: "Select how you prefer to receive your processed document.",
      options: ["Campus Pickup (Student Affairs)", "Official Digital PDF"],
      acceptedFileTypes: [],
    },
  },
];

const INITIAL_SERVICE_FORM = {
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

const createEmptyField = (type = "text") => ({
  fieldId: `fld_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
  label: "",
  type,
  required: true,
  placeholder: "",
  helpText: "",
  options: type === "select" ? ["Option 1", "Option 2"] : [],
  acceptedFileTypes: type === "file" ? ["jpg", "png", "webp"] : [],
});

export default function ServiceBuilderPage() {
  const { id } = useParams();
  const isCreateMode = !id;
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isCreateMode);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const [serviceInfo, setServiceInfo] = useState(INITIAL_SERVICE_FORM);
  const [showBasicInfoEditor, setShowBasicInfoEditor] = useState(isCreateMode);
  const [formFields, setFormFields] = useState([]);
  const [optionDrafts, setOptionDrafts] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [publishPromptOpen, setPublishPromptOpen] = useState(false);

  useEffect(() => {
    if (isCreateMode) return;

    let cancelled = false;
    const loadService = async () => {
      try {
        const res = await serviceCatalogService.getManageServiceById(id);
        const srv = res?.data;
        if (!cancelled && srv) {
          setServiceInfo({
            title: srv.title || "",
            category: srv.category || "",
            department: srv.department || "",
            processingTime: srv.processingTime || "",
            fee: String(srv.fee ?? 0),
            keywords: Array.isArray(srv.keywords)
              ? srv.keywords.join(", ")
              : "",
            description: srv.description || "",
            status: srv.status || "active",
            popular: Boolean(srv.popular),
          });
          setFormFields(
            Array.isArray(srv.formFields)
              ? srv.formFields.map((f, idx) => ({
                  fieldId: f.fieldId || `fld_${idx + 1}`,
                  label: f.label || "",
                  type: f.type || "text",
                  required: f.required !== undefined ? Boolean(f.required) : true,
                  placeholder: f.placeholder || "",
                  helpText: f.helpText || "",
                  options: Array.isArray(f.options) ? f.options : [],
                  acceptedFileTypes: Array.isArray(f.acceptedFileTypes)
                    ? f.acceptedFileTypes.filter((ext) =>
                        FILE_FORMAT_OPTIONS.includes(String(ext).toLowerCase()),
                      )
                    : [],
                }))
              : [],
          );
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message ||
              "Failed to load service configuration.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadService();
    return () => {
      cancelled = true;
    };
  }, [id, isCreateMode]);

  const handleServiceInfoChange = (e) => {
    const { name, value, type, checked } = e.target;
    setServiceInfo((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleAddField = (type) => {
    setFormFields((prev) => [...prev, createEmptyField(type)]);
    setFeedback({ type: "", text: "" });
  };

  const handleAddPreset = (presetField) => {
    setFormFields((prev) => [
      ...prev,
      {
        ...presetField,
        fieldId: `fld_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        options: [...(presetField.options || [])],
        acceptedFileTypes: [...(presetField.acceptedFileTypes || [])],
      },
    ]);
    setFeedback({ type: "", text: "" });
  };

  const handleUpdateField = (fieldId, patch) => {
    setFormFields((prev) =>
      prev.map((field) => {
        if (field.fieldId !== fieldId) return field;
        const updated = { ...field, ...patch };
        if (patch.type === "select" && updated.options.length === 0) {
          updated.options = ["Option 1", "Option 2"];
        }
        if (patch.type === "file" && updated.acceptedFileTypes.length === 0) {
          updated.acceptedFileTypes = ["jpg", "png", "webp"];
        }
        return updated;
      }),
    );
  };

  const handleMoveField = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= formFields.length) return;
    setFormFields((prev) => {
      const next = [...prev];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const handleDeleteField = (fieldId) => {
    setFormFields((prev) => prev.filter((f) => f.fieldId !== fieldId));
  };

  const handleAddOption = (fieldId) => {
    const raw = (optionDrafts[fieldId] || "").trim();
    if (!raw) return;

    setFormFields((prev) =>
      prev.map((f) => {
        if (f.fieldId !== fieldId) return f;
        if (f.options.some((opt) => opt.toLowerCase() === raw.toLowerCase())) {
          return f;
        }
        return { ...f, options: [...f.options, raw] };
      }),
    );
    setOptionDrafts((prev) => ({ ...prev, [fieldId]: "" }));
  };

  const handleRemoveOption = (fieldId, optionToRemove) => {
    setFormFields((prev) =>
      prev.map((f) =>
        f.fieldId === fieldId
          ? {
              ...f,
              options: f.options.filter((opt) => opt !== optionToRemove),
            }
          : f,
      ),
    );
  };

  const handleToggleFileFormat = (fieldId, ext) => {
    setFormFields((prev) =>
      prev.map((f) => {
        if (f.fieldId !== fieldId) return f;
        const exists = f.acceptedFileTypes.includes(ext);
        return {
          ...f,
          acceptedFileTypes: exists
            ? f.acceptedFileTypes.filter((item) => item !== ext)
            : [...f.acceptedFileTypes, ext],
        };
      }),
    );
  };

  const validateAll = () => {
    const errors = {};

    if (isCreateMode || showBasicInfoEditor) {
      if (!serviceInfo.title.trim() || serviceInfo.title.trim().length < 3) {
        errors.title = "Service title must be at least 3 characters.";
      }
      if (!serviceInfo.category.trim()) {
        errors.category = "Category is required.";
      }
      if (
        !serviceInfo.description.trim() ||
        serviceInfo.description.trim().length < 10
      ) {
        errors.description = "Description must be at least 10 characters.";
      }
      const feeNum = serviceInfo.fee === "" ? 0 : Number(serviceInfo.fee);
      if (Number.isNaN(feeNum) || feeNum < 0) {
        errors.fee = "Fee must be 0 or greater.";
      }
    }

    for (let i = 0; i < formFields.length; i += 1) {
      const f = formFields[i];
      if (!f.label.trim()) {
        errors.formFields = `Field #${i + 1} is missing a label.`;
        break;
      }
      if (f.type === "select" && f.options.length === 0) {
        errors.formFields = `Selection field "${f.label}" needs at least 1 choice option.`;
        break;
      }
    }

    return errors;
  };

  const performSave = async (chosenStatus) => {
    setSaving(true);
    setValidationErrors({});
    setFeedback({ type: "", text: "" });

    const sanitizedFields = formFields.map((f) => ({
      fieldId: f.fieldId,
      label: f.label.trim(),
      type: f.type,
      required: Boolean(f.required),
      placeholder: f.placeholder.trim(),
      helpText: f.helpText.trim(),
      options: f.type === "select" ? f.options : [],
      acceptedFileTypes: f.type === "file" ? f.acceptedFileTypes : [],
    }));

    const finalStatus = sanitizedFields.length === 0 ? "draft" : chosenStatus;

    try {
      if (isCreateMode) {
        const res = await serviceCatalogService.createService({
          title: serviceInfo.title.trim(),
          category: serviceInfo.category.trim(),
          department: serviceInfo.department.trim(),
          processingTime: serviceInfo.processingTime.trim(),
          fee: serviceInfo.fee === "" ? 0 : Number(serviceInfo.fee),
          keywords: serviceInfo.keywords,
          description: serviceInfo.description.trim(),
          status: finalStatus,
          popular: serviceInfo.popular,
          formFields: sanitizedFields,
        });
        const created = res.data;
        setServiceInfo((prev) => ({ ...prev, status: created.status }));
        setPublishPromptOpen(false);
        navigate(`/staff/services/${created._id}/builder`, {
          replace: true,
        });
        setFeedback({
          type: "success",
          text:
            created.status === "active"
              ? `"${created.title}" was created and published (Active) with ${sanitizedFields.length} field(s).`
              : `"${created.title}" was created as Draft with ${sanitizedFields.length} field(s).`,
        });
      } else if (showBasicInfoEditor) {
        const res = await serviceCatalogService.updateService(id, {
          title: serviceInfo.title.trim(),
          category: serviceInfo.category.trim(),
          department: serviceInfo.department.trim(),
          processingTime: serviceInfo.processingTime.trim(),
          fee: serviceInfo.fee === "" ? 0 : Number(serviceInfo.fee),
          keywords: serviceInfo.keywords,
          description: serviceInfo.description.trim(),
          status: finalStatus,
          popular: serviceInfo.popular,
          formFields: sanitizedFields,
        });
        setServiceInfo((prev) => ({ ...prev, status: res.data.status }));
        setPublishPromptOpen(false);
        setFeedback({
          type: "success",
          text:
            res.data.status === "active"
              ? `Saved and published "${res.data.title}" (Active) with ${sanitizedFields.length} field(s).`
              : `Saved "${res.data.title}" as Draft with ${sanitizedFields.length} field(s).`,
        });
      } else {
        const res = await serviceCatalogService.updateServiceFields(
          id,
          sanitizedFields,
          finalStatus,
        );
        setServiceInfo((prev) => ({ ...prev, status: res.data.status }));
        setPublishPromptOpen(false);
        setFeedback({
          type: "success",
          text:
            res.data.status === "active"
              ? `Saved ${sanitizedFields.length} field(s) and published "${res.data.title}" (Active).`
              : `Saved ${sanitizedFields.length} field(s) and kept "${res.data.title}" as Draft.`,
        });
      }
    } catch (err) {
      setPublishPromptOpen(false);
      setFeedback({
        type: "error",
        text:
          err.response?.data?.message ||
          "Failed to save service configuration.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errors = validateAll();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setFeedback({
        type: "error",
        text: errors.formFields || "Please fix the highlighted fields below.",
      });
      return;
    }

    // Services without any fields must automatically stay Draft
    if (formFields.length === 0) {
      await performSave("draft");
      return;
    }

    // When fields exist, let Staff choose whether to keep Draft or Publish
    setPublishPromptOpen(true);
  };

  if (loading) {
    return (
      <section className="builder-page">
        <div className="builder-card" style={{ textAlign: "center" }}>
          <Loader2
            size={28}
            style={{ animation: "services-spin 0.9s linear infinite" }}
          />
          <p>Loading service form builder...</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="builder-page">
        <div className="builder-banner error" role="alert">
          <span>{loadError}</span>
          <Link to="/services" className="builder-nav-btn">
            Back to Services
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="builder-page">
      {/* Header */}
      <header className="builder-hero">
        <div>
          <span className="builder-eyebrow">Staff Service Form Builder</span>
          <h1>
            {isCreateMode
              ? "Create Service & Required Fields"
              : `Configure Fields: ${serviceInfo.title}`}
          </h1>
          <p>
            Define every document upload, text field, or selection choice that
            students must complete when requesting this service.
          </p>
        </div>

        <div className="builder-nav-links">
          <Link to="/services" className="builder-nav-btn">
            <ArrowLeft size={16} />
            <span>Services Page</span>
          </Link>
          <Link to="/staff/services" className="builder-nav-btn">
            <span>Manage Services</span>
          </Link>
        </div>
      </header>

      {feedback.text && (
        <div className={`builder-banner ${feedback.type}`} role="status">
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
            style={{
              border: "none",
              background: "transparent",
              color: "inherit",
              cursor: "pointer",
            }}
            aria-label="Close alert"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form onSubmit={handleSave} noValidate>
        {/* Service Basic Info (Always open in Create Mode, toggleable in Builder Mode) */}
        <div className="builder-card">
          <div className="builder-card-header">
            <h2>
              1. Service Information
              {!isCreateMode && serviceInfo.status === "draft" && (
                <span
                  style={{
                    fontSize: "12px",
                    backgroundColor: "#fef3c7",
                    color: "#92400e",
                    padding: "3px 10px",
                    borderRadius: "999px",
                  }}
                >
                  Draft
                </span>
              )}
            </h2>

            {!isCreateMode && (
              <button
                type="button"
                className="preset-chip"
                onClick={() => setShowBasicInfoEditor((prev) => !prev)}
              >
                {showBasicInfoEditor
                  ? "Hide Basic Details"
                  : "Edit Basic Details"}
              </button>
            )}
          </div>

          {showBasicInfoEditor ? (
            <div className="builder-service-grid">
              <div className="builder-field">
                <label htmlFor="bld-title">Service Name *</label>
                <input
                  id="bld-title"
                  name="title"
                  type="text"
                  value={serviceInfo.title}
                  onChange={handleServiceInfoChange}
                  placeholder="e.g., Official Academic Transcript"
                />
                {validationErrors.title && (
                  <span className="builder-error-text">
                    {validationErrors.title}
                  </span>
                )}
              </div>

              <div className="builder-field">
                <label htmlFor="bld-category">Category *</label>
                <input
                  id="bld-category"
                  name="category"
                  type="text"
                  list="bld-category-list"
                  value={serviceInfo.category}
                  onChange={handleServiceInfoChange}
                  placeholder="e.g., Academic Services"
                />
                <datalist id="bld-category-list">
                  {DEFAULT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
                {validationErrors.category && (
                  <span className="builder-error-text">
                    {validationErrors.category}
                  </span>
                )}
              </div>

              <div className="builder-field">
                <label htmlFor="bld-department">Department / Office</label>
                <input
                  id="bld-department"
                  name="department"
                  type="text"
                  value={serviceInfo.department}
                  onChange={handleServiceInfoChange}
                  placeholder="e.g., Office of Student Affairs"
                />
              </div>

              <div className="builder-field">
                <label htmlFor="bld-time">Processing Time</label>
                <input
                  id="bld-time"
                  name="processingTime"
                  type="text"
                  value={serviceInfo.processingTime}
                  onChange={handleServiceInfoChange}
                  placeholder="e.g., 2-3 business days"
                />
              </div>

              <div className="builder-field">
                <label htmlFor="bld-fee">Fee (EGP)</label>
                <input
                  id="bld-fee"
                  name="fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={serviceInfo.fee}
                  onChange={handleServiceInfoChange}
                />
                {validationErrors.fee && (
                  <span className="builder-error-text">
                    {validationErrors.fee}
                  </span>
                )}
              </div>

              <div className="builder-field">
                <label htmlFor="bld-status">Availability Status</label>
                <select
                  id="bld-status"
                  name="status"
                  value={formFields.length === 0 ? "draft" : serviceInfo.status}
                  onChange={handleServiceInfoChange}
                >
                  <option value="active" disabled={formFields.length === 0}>
                    Active (Visible to students)
                  </option>
                  <option value="draft">Draft (Hidden / Unavailable)</option>
                </select>
                {formFields.length === 0 && (
                  <span className="preview-help">
                    Services without fields are saved as Draft automatically.
                  </span>
                )}
              </div>

              <div className="builder-field full-width">
                <label htmlFor="bld-keywords">
                  Search Keywords (comma-separated)
                </label>
                <input
                  id="bld-keywords"
                  name="keywords"
                  type="text"
                  value={serviceInfo.keywords}
                  onChange={handleServiceInfoChange}
                  placeholder="e.g., id card, embassy, stamped, certificate"
                />
              </div>

              <div className="builder-field full-width">
                <label htmlFor="bld-desc">Description *</label>
                <textarea
                  id="bld-desc"
                  name="description"
                  value={serviceInfo.description}
                  onChange={handleServiceInfoChange}
                  placeholder="Explain what this service provides..."
                />
                {validationErrors.description && (
                  <span className="builder-error-text">
                    {validationErrors.description}
                  </span>
                )}
              </div>

              <div className="builder-field full-width">
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    cursor: "pointer",
                  }}
                >
                  <input
                    id="bld-popular"
                    name="popular"
                    type="checkbox"
                    style={{ width: "16px", height: "16px" }}
                    checked={serviceInfo.popular}
                    onChange={handleServiceInfoChange}
                  />
                  <span>Highlight as Popular Service</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="preview-service-meta" style={{ marginBottom: 0 }}>
              <h3>
                {serviceInfo.title} — {serviceInfo.category}
              </h3>
              <p>{serviceInfo.description}</p>
            </div>
          )}
        </div>

        {/* Workspace: Form Fields Builder + Live Preview */}
        <div className="builder-workspace">
          {/* Left: Builder */}
          <div className="builder-card">
            <div className="builder-card-header">
              <h2>2. Student Request Fields ({formFields.length})</h2>
            </div>

            <div className="add-field-toolbar">
              <button
                type="button"
                className="add-field-type-btn"
                onClick={() => handleAddField("text")}
              >
                <Type size={15} />
                <span>+ Text Input</span>
              </button>
              <button
                type="button"
                className="add-field-type-btn"
                onClick={() => handleAddField("textarea")}
              >
                <AlignLeft size={15} />
                <span>+ Long Text</span>
              </button>
              <button
                type="button"
                className="add-field-type-btn"
                onClick={() => handleAddField("file")}
              >
                <FileUp size={15} />
                <span>+ Document Upload</span>
              </button>
              <button
                type="button"
                className="add-field-type-btn"
                onClick={() => handleAddField("select")}
              >
                <ListChecks size={15} />
                <span>+ Selection Choice</span>
              </button>
            </div>

            <div className="presets-row">
              <span className="presets-label">Quick presets:</span>
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="preset-chip"
                  onClick={() => handleAddPreset(preset.field)}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {formFields.length === 0 ? (
              <div className="empty-fields-box">
                No custom fields added yet. Use the buttons above to add text
                fields, document uploads (e.g., National ID photo), or choice
                dropdowns required for this service.
              </div>
            ) : (
              <div className="fields-stack">
                {formFields.map((field, index) => {
                  const meta =
                    FIELD_TYPE_META[field.type] || FIELD_TYPE_META.text;
                  const TypeIcon = meta.icon;

                  return (
                    <div className="field-editor-item" key={field.fieldId}>
                      <div className="field-editor-top">
                        <span className="field-index-badge">
                          <TypeIcon size={13} />
                          Field #{index + 1} — {meta.label}
                        </span>

                        <div className="field-editor-controls">
                          <button
                            type="button"
                            className="icon-square-btn"
                            disabled={index === 0}
                            onClick={() => handleMoveField(index, -1)}
                            title="Move up"
                            aria-label="Move field up"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-square-btn"
                            disabled={index === formFields.length - 1}
                            onClick={() => handleMoveField(index, 1)}
                            title="Move down"
                            aria-label="Move field down"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-square-btn danger"
                            onClick={() => handleDeleteField(field.fieldId)}
                            title="Remove field"
                            aria-label="Remove field"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="field-editor-grid">
                        <div className="builder-field">
                          <label>Field Label *</label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) =>
                              handleUpdateField(field.fieldId, {
                                label: e.target.value,
                              })
                            }
                            placeholder="e.g., National ID Photo / Passport Number"
                          />
                        </div>

                        <div className="builder-field">
                          <label>Field Type</label>
                          <select
                            value={field.type}
                            onChange={(e) =>
                              handleUpdateField(field.fieldId, {
                                type: e.target.value,
                              })
                            }
                          >
                            <option value="text">Text Input</option>
                            <option value="textarea">Long Text / Notes</option>
                            <option value="file">Document / File Upload</option>
                            <option value="select">Selection / Choice</option>
                          </select>
                        </div>
                      </div>

                      <div className="field-editor-grid">
                        {field.type !== "file" ? (
                          <div className="builder-field">
                            <label>Placeholder</label>
                            <input
                              type="text"
                              value={field.placeholder}
                              onChange={(e) =>
                                handleUpdateField(field.fieldId, {
                                  placeholder: e.target.value,
                                })
                              }
                              placeholder="Hint inside input..."
                            />
                          </div>
                        ) : (
                          <div className="builder-field">
                            <label>Allowed Document Formats</label>
                            <div className="ext-pills">
                              {FILE_FORMAT_OPTIONS.map((ext) => {
                                const selected =
                                  field.acceptedFileTypes.includes(ext);
                                return (
                                  <button
                                    key={ext}
                                    type="button"
                                    className={`ext-pill ${
                                      selected ? "selected" : ""
                                    }`}
                                    onClick={() =>
                                      handleToggleFileFormat(field.fieldId, ext)
                                    }
                                  >
                                    {ext.toUpperCase()}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="builder-field">
                          <label>Required Setting</label>
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "9px 12px",
                              border: "1px solid #c6d6ec",
                              borderRadius: "10px",
                              backgroundColor: "#f9f3eb",
                              cursor: "pointer",
                            }}
                          >
                            <input
                              type="checkbox"
                              style={{ width: "16px", height: "16px" }}
                              checked={field.required}
                              onChange={(e) =>
                                handleUpdateField(field.fieldId, {
                                  required: e.target.checked,
                                })
                              }
                            />
                            <span>
                              {field.required
                                ? "Required from student"
                                : "Optional field"}
                            </span>
                          </label>
                        </div>
                      </div>

                      <div className="builder-field">
                        <label>Instructions / Help Text</label>
                        <input
                          type="text"
                          value={field.helpText}
                          onChange={(e) =>
                            handleUpdateField(field.fieldId, {
                              helpText: e.target.value,
                            })
                          }
                          placeholder="Instructions shown under this field (optional)"
                        />
                      </div>

                      {field.type === "select" && (
                        <div className="options-box">
                          <label
                            style={{
                              fontSize: "12.5px",
                              fontWeight: "700",
                              color: "#1a3e6c",
                            }}
                          >
                            Selection Options ({field.options.length})
                          </label>

                          <div className="options-chips">
                            {field.options.map((opt) => (
                              <span key={opt} className="option-chip">
                                {opt}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveOption(field.fieldId, opt)
                                  }
                                  aria-label={`Remove ${opt}`}
                                >
                                  <X size={13} />
                                </button>
                              </span>
                            ))}
                          </div>

                          <div className="options-add-row">
                            <input
                              type="text"
                              value={optionDrafts[field.fieldId] || ""}
                              onChange={(e) =>
                                setOptionDrafts((prev) => ({
                                  ...prev,
                                  [field.fieldId]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddOption(field.fieldId);
                                }
                              }}
                              placeholder="Type a new option and click Add..."
                              style={{
                                padding: "8px 10px",
                                border: "1px solid #c6d6ec",
                                borderRadius: "8px",
                                fontSize: "13px",
                              }}
                            />
                            <button
                              type="button"
                              className="options-add-btn"
                              onClick={() => handleAddOption(field.fieldId)}
                            >
                              <Plus
                                size={14}
                                style={{ verticalAlign: "-2px" }}
                              />{" "}
                              Add
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="builder-save-bar">
              <button
                type="submit"
                className="builder-save-btn"
                disabled={saving}
              >
                <Save size={16} />
                <span>
                  {saving
                    ? "Saving..."
                    : isCreateMode
                      ? "Create Service & Save Fields"
                      : "Save Form Configuration"}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Live Student Preview */}
          <aside className="builder-card preview-card">
            <div className="builder-card-header">
              <h2>
                <Eye size={18} />
                Live Student Preview
              </h2>
            </div>

            <div className="preview-service-meta">
              <h3>{serviceInfo.title || "Untitled Service"}</h3>
              <p>
                {serviceInfo.category || "Category"} •{" "}
                {Number(serviceInfo.fee) > 0
                  ? `EGP ${Number(serviceInfo.fee).toFixed(2)}`
                  : "FREE"}
              </p>
            </div>

            {formFields.length === 0 ? (
              <p style={{ color: "#64748b", fontSize: "13.5px", margin: 0 }}>
                Add fields on the left to preview how students will fill out
                this service&apos;s requirements.
              </p>
            ) : (
              <div className="preview-form-stack">
                {formFields.map((field) => (
                  <div className="preview-field" key={field.fieldId}>
                    <label>
                      {field.label || "Untitled Field"}
                      {field.required && (
                        <span className="preview-required-star">*</span>
                      )}
                    </label>

                    {field.type === "text" && (
                      <input
                        type="text"
                        disabled
                        className="preview-input-box"
                        placeholder={field.placeholder || "Student text input"}
                      />
                    )}

                    {field.type === "textarea" && (
                      <textarea
                        disabled
                        rows={3}
                        className="preview-input-box"
                        placeholder={
                          field.placeholder || "Student detailed response"
                        }
                      />
                    )}

                    {field.type === "select" && (
                      <select className="preview-input-box" defaultValue="">
                        <option value="" disabled>
                          {field.placeholder || "Select an option..."}
                        </option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}

                    {field.type === "file" && (
                      <div className="preview-file-drop">
                        <FileUp
                          size={18}
                          style={{ display: "block", margin: "0 auto 5px" }}
                        />
                        Upload Image (
                        {field.acceptedFileTypes.length > 0
                          ? field.acceptedFileTypes
                              .map((e) => e.toUpperCase())
                              .join(", ")
                          : "JPG, PNG, WEBP"}
                        )
                      </div>
                    )}

                    {field.helpText && (
                      <p className="preview-help">{field.helpText}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </form>

      {publishPromptOpen && (
        <div
          className="builder-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-choice-title"
        >
          <div className="builder-modal-card">
            <h3 id="publish-choice-title">Choose Service Status</h3>
            <p>
              This service has <strong>{formFields.length}</strong> required{" "}
              {formFields.length === 1 ? "field" : "fields"}. Would you like to
              keep it as a <strong>Draft</strong> or{" "}
              <strong>Publish</strong> it so students can see and request it?
            </p>

            <div className="builder-modal-actions">
              <button
                type="button"
                className="builder-choice-btn publish"
                disabled={saving}
                onClick={() => performSave("active")}
              >
                <div>
                  <div>{saving ? "Saving..." : "Publish Now (Active)"}</div>
                  <div className="builder-choice-sub">
                    Visible to students immediately on the Services page
                  </div>
                </div>
                <span>→</span>
              </button>

              <button
                type="button"
                className="builder-choice-btn draft"
                disabled={saving}
                onClick={() => performSave("draft")}
              >
                <div>
                  <div>{saving ? "Saving..." : "Keep as Draft"}</div>
                  <div className="builder-choice-sub">
                    Save fields privately; hidden from students until published
                  </div>
                </div>
                <span>→</span>
              </button>

              <button
                type="button"
                className="builder-modal-cancel"
                disabled={saving}
                onClick={() => setPublishPromptOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
