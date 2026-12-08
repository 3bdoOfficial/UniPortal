import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileUp, X } from "lucide-react";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const normalizeExt = (ext) => {
  const clean = String(ext || "").toLowerCase().replace(/^\./, "");
  return clean === "jpeg" ? "jpg" : clean;
};

const getAllowedFormatsLabel = (acceptedFileTypes = []) => {
  const clean = (acceptedFileTypes || []).filter((e) =>
    ["jpg", "jpeg", "png", "webp"].includes(String(e).toLowerCase()),
  );
  if (clean.length === 0) return "JPG, PNG, WEBP";
  return clean.map((e) => e.toUpperCase()).join(", ");
};

const getAcceptMimeAttr = (acceptedFileTypes = []) => {
  const mimes = new Set();
  for (const raw of acceptedFileTypes || []) {
    const ext = normalizeExt(raw);
    if (ext === "jpg") mimes.add("image/jpeg");
    if (ext === "png") mimes.add("image/png");
    if (ext === "webp") mimes.add("image/webp");
  }
  return mimes.size > 0 ? Array.from(mimes).join(",") : ALLOWED_IMAGE_MIMES.join(",");
};

function FilePreviewThumbnail({ file }) {
  const previewUrl = useMemo(
    () => (file instanceof File ? URL.createObjectURL(file) : ""),
    [file],
  );

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  if (!previewUrl) return null;

  return (
    <img
      src={previewUrl}
      alt={file.name}
      style={{
        width: "100%",
        maxHeight: "170px",
        objectFit: "contain",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        backgroundColor: "#ffffff",
        marginBottom: "0.6rem",
      }}
    />
  );
}

export default function ServiceFormModal({
  service,
  initialValues = {},
  onSave,
  onClose,
}) {
  const fields = Array.isArray(service?.formFields) ? service.formFields : [];
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const handleTextChange = (fieldId, nextValue) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => ({ ...prev, [fieldId]: "" }));
    }
  };

  const handleFileChange = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        [field.fieldId]: "Only JPG, PNG, and WEBP images are allowed.",
      }));
      e.target.value = "";
      return;
    }

    if (Array.isArray(field.acceptedFileTypes) && field.acceptedFileTypes.length > 0) {
      const cleanAllowed = field.acceptedFileTypes
        .map(normalizeExt)
        .filter((ext) => ["jpg", "png", "webp"].includes(ext));
      if (cleanAllowed.length > 0) {
        const allowed = new Set(cleanAllowed);
        const mimeExt = normalizeExt(file.type.split("/")[1]);
        if (!allowed.has(mimeExt)) {
          setFieldErrors((prev) => ({
            ...prev,
            [field.fieldId]: `Please upload an image in one of: ${getAllowedFormatsLabel(field.acceptedFileTypes)}.`,
          }));
          e.target.value = "";
          return;
        }
      }
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        [field.fieldId]: "Image size must not exceed 5 MB.",
      }));
      e.target.value = "";
      return;
    }

    setValues((prev) => ({ ...prev, [field.fieldId]: file }));
    setFieldErrors((prev) => ({ ...prev, [field.fieldId]: "" }));
  };

  const handleRemoveFile = (fieldId) => {
    setValues((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const handleSaveSubmit = (e) => {
    e.preventDefault();
    const errors = {};

    for (const field of fields) {
      if (field.required === false) continue;
      const val = values[field.fieldId];

      if (field.type === "file") {
        if (!(val instanceof File)) {
          errors[field.fieldId] = `Please upload "${field.label}".`;
        }
      } else {
        const clean = typeof val === "string" ? val.trim() : "";
        if (!clean) {
          errors[field.fieldId] = `"${field.label}" is required.`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    onSave(values);
  };

  const handleSaveDraftAndClose = () => {
    onSave(values);
  };

  return (
    <div
      style={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-form-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleSaveDraftAndClose();
      }}
    >
      <div style={styles.modalCard}>
        <div style={styles.modalHeader}>
          <div>
            <span style={styles.eyebrow}>Required Service Information</span>
            <h2 id="service-form-modal-title" style={styles.modalTitle}>
              {service?.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleSaveDraftAndClose}
            aria-label="Close modal"
            style={styles.closeBtn}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSaveSubmit} style={styles.form}>
          <div style={styles.fieldsBody}>
            {fields.length === 0 ? (
              <p style={styles.emptyText}>
                This service does not require any additional fields.
              </p>
            ) : (
              fields.map((field) => {
                const val = values[field.fieldId];
                const err = fieldErrors[field.fieldId];
                const isFileSelected = val instanceof File;

                return (
                  <div key={field.fieldId} style={styles.fieldGroup}>
                    <label style={styles.label}>
                      {field.label}
                      {field.required !== false ? (
                        <span style={styles.requiredStar}> *</span>
                      ) : (
                        <span style={styles.optionalTag}> (Optional)</span>
                      )}
                    </label>

                    {field.type === "text" && (
                      <input
                        type="text"
                        value={typeof val === "string" ? val : ""}
                        onChange={(e) =>
                          handleTextChange(field.fieldId, e.target.value)
                        }
                        placeholder={field.placeholder || "Enter your answer..."}
                        style={{
                          ...styles.input,
                          ...(err ? styles.inputError : {}),
                        }}
                      />
                    )}

                    {field.type === "textarea" && (
                      <textarea
                        rows={3}
                        value={typeof val === "string" ? val : ""}
                        onChange={(e) =>
                          handleTextChange(field.fieldId, e.target.value)
                        }
                        placeholder={
                          field.placeholder || "Write your details here..."
                        }
                        style={{
                          ...styles.input,
                          resize: "vertical",
                          ...(err ? styles.inputError : {}),
                        }}
                      />
                    )}

                    {field.type === "select" && (
                      <select
                        value={typeof val === "string" ? val : ""}
                        onChange={(e) =>
                          handleTextChange(field.fieldId, e.target.value)
                        }
                        style={{
                          ...styles.input,
                          ...(err ? styles.inputError : {}),
                        }}
                      >
                        <option value="">
                          {field.placeholder || "Select an option..."}
                        </option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}

                    {field.type === "file" && (
                      <div
                        style={{
                          ...styles.uploadBox,
                          ...(err ? styles.uploadBoxError : {}),
                        }}
                      >
                        {isFileSelected && <FilePreviewThumbnail file={val} />}

                        <div style={styles.uploadActionsRow}>
                          <label
                            htmlFor={`modal-file-${field.fieldId}`}
                            style={styles.uploadBtn}
                          >
                            <FileUp size={15} />
                            <span>
                              {isFileSelected ? "Change Image" : "Upload Image"}
                            </span>
                          </label>

                          {isFileSelected && (
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(field.fieldId)}
                              style={styles.removeFileBtn}
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <input
                          id={`modal-file-${field.fieldId}`}
                          type="file"
                          accept={getAcceptMimeAttr(field.acceptedFileTypes)}
                          onChange={(e) => handleFileChange(field, e)}
                          style={{ display: "none" }}
                        />

                        <div style={styles.uploadHint}>
                          {isFileSelected
                            ? `Selected: ${val.name}`
                            : `Allowed image formats: ${getAllowedFormatsLabel(
                                field.acceptedFileTypes,
                              )} (Max 5 MB)`}
                        </div>
                      </div>
                    )}

                    {field.helpText && (
                      <p style={styles.helpText}>{field.helpText}</p>
                    )}

                    {err && <span style={styles.errorText}>{err}</span>}
                  </div>
                );
              })
            )}
          </div>

          <div style={styles.modalFooter}>
            <button
              type="button"
              onClick={handleSaveDraftAndClose}
              style={styles.secondaryBtn}
            >
              Save Draft &amp; Close
            </button>
            <button type="submit" style={styles.primaryBtn}>
              <CheckCircle2 size={16} />
              <span>Confirm Required Fields</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "1.25rem",
    zIndex: 1200,
  },
  modalCard: {
    width: "100%",
    maxWidth: "600px",
    maxHeight: "88vh",
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "18px",
    boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem",
    padding: "1.25rem 1.5rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
  },
  eyebrow: {
    display: "block",
    fontSize: "0.75rem",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#C6D6EC",
    marginBottom: "0.2rem",
  },
  modalTitle: {
    margin: 0,
    fontSize: "1.25rem",
    fontWeight: "800",
    color: "#ffffff",
  },
  closeBtn: {
    width: "34px",
    height: "34px",
    borderRadius: "8px",
    border: "1px solid rgba(198, 214, 236, 0.4)",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    color: "#ffffff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    flex: 1,
  },
  fieldsBody: {
    padding: "1.4rem 1.5rem",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
  },
  emptyText: {
    margin: 0,
    color: "#475569",
    fontSize: "0.95rem",
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
  },
  label: {
    fontSize: "0.92rem",
    fontWeight: "700",
    color: "#1A3E6C",
  },
  requiredStar: {
    color: "#dc2626",
  },
  optionalTag: {
    fontSize: "0.8rem",
    fontWeight: "600",
    color: "#64748b",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0.7rem 0.9rem",
    borderRadius: "10px",
    border: "1.5px solid #C6D6EC",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "0.95rem",
    fontFamily: "inherit",
  },
  inputError: {
    borderColor: "#dc2626",
    backgroundColor: "#fef2f2",
  },
  uploadBox: {
    border: "1.5px dashed #3D6DA3",
    borderRadius: "10px",
    padding: "0.9rem",
    backgroundColor: "#f8fafc",
  },
  uploadBoxError: {
    borderColor: "#dc2626",
    backgroundColor: "#fef2f2",
  },
  uploadActionsRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.65rem",
    flexWrap: "wrap",
  },
  uploadBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    padding: "0.55rem 0.95rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    borderRadius: "8px",
    fontSize: "0.86rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  removeFileBtn: {
    padding: "0.52rem 0.85rem",
    backgroundColor: "#ffffff",
    color: "#dc2626",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    fontSize: "0.84rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  uploadHint: {
    marginTop: "0.5rem",
    fontSize: "0.8rem",
    color: "#475569",
    fontWeight: "500",
  },
  helpText: {
    margin: 0,
    fontSize: "0.82rem",
    color: "#64748b",
  },
  errorText: {
    fontSize: "0.82rem",
    color: "#dc2626",
    fontWeight: "600",
  },
  modalFooter: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "0.75rem",
    flexWrap: "wrap",
    padding: "1rem 1.5rem",
    borderTop: "1px solid #e2e8f0",
    backgroundColor: "#f8fafc",
  },
  primaryBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
    padding: "0.7rem 1.25rem",
    borderRadius: "10px",
    border: "none",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    fontWeight: "700",
    fontSize: "0.92rem",
    cursor: "pointer",
  },
  secondaryBtn: {
    padding: "0.7rem 1.1rem",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    color: "#334155",
    fontWeight: "700",
    fontSize: "0.9rem",
    cursor: "pointer",
  },
};
