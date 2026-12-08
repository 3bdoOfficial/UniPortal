import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FileUp } from "lucide-react";
import { requestService } from "../services/requestService";
import { serviceCatalogService } from "../services/serviceCatalogService";
import { ProtectedImage } from "../components/ProtectedFile";
import { resolveImageUrl } from "../utils/imageUrl";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const normalizeExt = (ext) => {
  const clean = String(ext || "").toLowerCase().replace(/^\./, "");
  return clean === "jpeg" ? "jpg" : clean;
};

const getCleanImageExts = (acceptedFileTypes = []) =>
  (acceptedFileTypes || [])
    .map(normalizeExt)
    .filter((ext) => ["jpg", "png", "webp"].includes(ext));

function FileThumb({ file, existingUrl, alt }) {
  const localUrl = useMemo(
    () => (file instanceof File ? URL.createObjectURL(file) : ""),
    [file],
  );

  useEffect(() => {
    if (!localUrl) return undefined;
    return () => URL.revokeObjectURL(localUrl);
  }, [localUrl]);

  const src = localUrl || resolveImageUrl(existingUrl);
  if (!src) return null;

  return (
    <ProtectedImage
      src={src}
      alt={alt}
      style={{
        display: "block",
        maxWidth: "100%",
        maxHeight: "180px",
        objectFit: "contain",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        backgroundColor: "#ffffff",
        marginBottom: "0.6rem",
      }}
    />
  );
}

export default function EditRequestPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [fieldDefs, setFieldDefs] = useState([]);
  const [serviceName, setServiceName] = useState("");
  const [description, setDescription] = useState("");
  const [originalDescription, setOriginalDescription] = useState("");
  const [originalServiceName, setOriginalServiceName] = useState("");

  const [textValues, setTextValues] = useState({});
  const [existingFiles, setExistingFiles] = useState({});
  const [newFiles, setNewFiles] = useState({});
  const [removedFiles, setRemovedFiles] = useState({});
  const [paymentImage, setPaymentImage] = useState(null);
  const [hasEditedFields, setHasEditedFields] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchRequestAndService = async () => {
      try {
        const response = await requestService.getRequestById(id);
        const reqData = response.data;
        if (cancelled) return;

        setRequest(reqData);
        setServiceName(reqData.serviceName || "");
        setOriginalServiceName(reqData.serviceName || "");
        setDescription(reqData.description || "");
        setOriginalDescription(reqData.description || "");

        const existingResponses = Array.isArray(reqData.formResponses)
          ? reqData.formResponses
          : [];
        const initialTexts = {};
        const initialFiles = {};
        for (const resp of existingResponses) {
          if (resp.type === "file") {
            initialFiles[resp.fieldId] = {
              fileUrl: resp.fileUrl || "",
              fileName: resp.fileName || "",
            };
          } else {
            initialTexts[resp.fieldId] = resp.value || "";
          }
        }
        setTextValues(initialTexts);
        setExistingFiles(initialFiles);

        let loadedFields = [];
        if (reqData.service) {
          try {
            const srvRes = await serviceCatalogService.getPublicServiceById(
              reqData.service,
            );
            if (!cancelled && Array.isArray(srvRes?.data?.formFields)) {
              loadedFields = srvRes.data.formFields;
            }
          } catch {
            // Fall back to existing formResponses definitions if service was modified/archived
          }
        }

        if (loadedFields.length === 0 && existingResponses.length > 0) {
          loadedFields = existingResponses.map((r) => ({
            fieldId: r.fieldId,
            label: r.label,
            type: r.type,
            required: r.type === "file" ? Boolean(r.fileUrl) : Boolean(r.value),
            options: [],
            acceptedFileTypes: [],
          }));
        }

        if (!cancelled) {
          setFieldDefs(loadedFields);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load request.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchRequestAndService();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const isCatalogRequest = Boolean(
    request?.service ||
      (Array.isArray(request?.services) && request.services.length > 0),
  );

  const handleFieldTextChange = (fieldId, value) => {
    setTextValues((prev) => ({ ...prev, [fieldId]: value }));
    setHasEditedFields(true);
    if (error) setError("");
  };

  const handleFieldFileChange = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setError("Only JPG, PNG, and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    const cleanAllowed = getCleanImageExts(field.acceptedFileTypes);
    if (cleanAllowed.length > 0) {
      const mimeExt = normalizeExt(file.type.split("/")[1]);
      if (!cleanAllowed.includes(mimeExt)) {
        setError(
          `"${field.label}" only accepts: ${cleanAllowed
            .map((x) => x.toUpperCase())
            .join(", ")}.`,
        );
        e.target.value = "";
        return;
      }
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setNewFiles((prev) => ({ ...prev, [field.fieldId]: file }));
    setRemovedFiles((prev) => ({ ...prev, [field.fieldId]: false }));
    setHasEditedFields(true);
    if (error) setError("");
  };

  const handleRemoveFieldFile = (fieldId) => {
    setNewFiles((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    setRemovedFiles((prev) => ({ ...prev, [fieldId]: true }));
    setHasEditedFields(true);
  };

  const handlePaymentImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setError("Payment receipt must be a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Payment receipt size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setPaymentImage(file);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isCatalogRequest && serviceName.trim().length < 3) {
      setError("Service name must be at least 3 characters.");
      return;
    }

    if (description.trim().length < 10) {
      setError("Description must be at least 10 characters.");
      return;
    }

    for (const field of fieldDefs) {
      if (field.required === false) continue;

      if (field.type === "file") {
        const hasNew = newFiles[field.fieldId] instanceof File;
        const hasExisting =
          !removedFiles[field.fieldId] &&
          Boolean(existingFiles[field.fieldId]?.fileUrl);
        if (!hasNew && !hasExisting) {
          setError(`"${field.label}" image is required.`);
          return;
        }
      } else {
        const val = String(textValues[field.fieldId] || "").trim();
        if (!val) {
          setError(`"${field.label}" is required.`);
          return;
        }
      }
    }

    const descriptionChanged =
      description.trim() !== originalDescription.trim();
    const serviceNameChanged =
      !isCatalogRequest && serviceName.trim() !== originalServiceName.trim();
    const hasChanges =
      descriptionChanged ||
      serviceNameChanged ||
      hasEditedFields ||
      Boolean(paymentImage);

    if (!hasChanges) {
      setError("No changes detected. Please edit at least one field.");
      return;
    }

    try {
      setSaving(true);

      const serializedResponses = fieldDefs.map((field) => {
        if (field.type === "file") {
          return {
            fieldId: field.fieldId,
            label: field.label,
            type: field.type,
            removeFile: Boolean(removedFiles[field.fieldId]),
          };
        }
        return {
          fieldId: field.fieldId,
          label: field.label,
          type: field.type,
          value: String(textValues[field.fieldId] || "").trim(),
        };
      });

      await requestService.updateRequest(id, {
        ...(!isCatalogRequest && { serviceName: serviceName.trim() }),
        description: description.trim(),
        ...(fieldDefs.length > 0 && {
          formResponses: serializedResponses,
          filesByFieldId: newFiles,
        }),
        ...(paymentImage && { paymentImage }),
      });

      navigate(`/requests/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update request.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading request...</p>;
  }

  if (!request) {
    return (
      <div style={styles.card}>
        <p style={{ color: "#b91c1c", fontWeight: "600" }}>
          {error || "Request not found."}
        </p>
        <Link to="/requests" style={styles.cancelLink}>
          ← Back to My Requests
        </Link>
      </div>
    );
  }

  if (request.status !== "Pending") {
    return (
      <div style={styles.card}>
        <h1 style={{ color: "#1A3E6C", marginTop: 0 }}>Edit Request</h1>
        <p style={{ color: "#991b1b", fontWeight: "600" }}>
          This request is currently <strong>{request.status}</strong>. Only
          Pending requests can be edited.
        </p>
        <Link to={`/requests/${id}`} style={styles.cancelLink}>
          ← Back to Request Details
        </Link>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <div style={styles.headerRow}>
        <h1 style={{ color: "#1A3E6C", margin: 0 }}>Edit Request</h1>
        {request.requestNumber && (
          <span style={styles.numberPill}>#{request.requestNumber}</span>
        )}
      </div>

      {error && <div style={styles.errorBox}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Service Name</label>
          <input
            type="text"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            disabled={isCatalogRequest}
            required
            minLength={3}
            maxLength={200}
            style={{
              ...styles.input,
              ...(isCatalogRequest ? styles.inputDisabled : {}),
            }}
          />
          {isCatalogRequest && (
            <span style={styles.helpText}>
              Service name is locked to the selected university service.
            </span>
          )}
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Description / Notes</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            minLength={10}
            maxLength={1000}
            rows={4}
            style={styles.input}
          />
        </div>

        {fieldDefs.length > 0 && (
          <div style={styles.sectionBox}>
            <h2 style={styles.sectionTitle}>
              Service Form Fields ({fieldDefs.length})
            </h2>

            <div style={styles.fieldsStack}>
              {fieldDefs.map((field) => {
                const currentNewFile = newFiles[field.fieldId];
                const currentExisting = existingFiles[field.fieldId];
                const isRemoved = Boolean(removedFiles[field.fieldId]);
                const hasPreview =
                  currentNewFile instanceof File ||
                  (!isRemoved && Boolean(currentExisting?.fileUrl));

                return (
                  <div key={field.fieldId} style={styles.subField}>
                    <label style={styles.label}>
                      {field.label}
                      {field.required !== false ? (
                        <span style={{ color: "#dc2626" }}> *</span>
                      ) : (
                        <span style={styles.optionalTag}> (Optional)</span>
                      )}
                    </label>

                    {field.type === "text" && (
                      <input
                        type="text"
                        value={textValues[field.fieldId] || ""}
                        onChange={(e) =>
                          handleFieldTextChange(field.fieldId, e.target.value)
                        }
                        placeholder={field.placeholder || "Enter value..."}
                        style={styles.input}
                      />
                    )}

                    {field.type === "textarea" && (
                      <textarea
                        rows={3}
                        value={textValues[field.fieldId] || ""}
                        onChange={(e) =>
                          handleFieldTextChange(field.fieldId, e.target.value)
                        }
                        placeholder={field.placeholder || "Enter details..."}
                        style={styles.input}
                      />
                    )}

                    {field.type === "select" && (
                      <select
                        value={textValues[field.fieldId] || ""}
                        onChange={(e) =>
                          handleFieldTextChange(field.fieldId, e.target.value)
                        }
                        style={styles.input}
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
                      <div style={styles.uploadBox}>
                        {hasPreview && (
                          <FileThumb
                            file={currentNewFile}
                            existingUrl={
                              !isRemoved ? currentExisting?.fileUrl : ""
                            }
                            alt={field.label}
                          />
                        )}

                        <div style={styles.uploadActions}>
                          <label
                            htmlFor={`edit-file-${field.fieldId}`}
                            style={styles.uploadBtn}
                          >
                            <FileUp size={15} />
                            <span>
                              {hasPreview ? "Replace Image" : "Upload Image"}
                            </span>
                          </label>

                          {hasPreview && field.required === false && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveFieldFile(field.fieldId)
                              }
                              style={styles.removeBtn}
                            >
                              Remove Image
                            </button>
                          )}
                        </div>

                        <input
                          id={`edit-file-${field.fieldId}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleFieldFileChange(field, e)}
                          style={{ display: "none" }}
                        />
                      </div>
                    )}

                    {field.helpText && (
                      <span style={styles.helpText}>{field.helpText}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(request.imageUrl || Number(request.totalFee) > 0) && (
          <div style={styles.sectionBox}>
            <h2 style={styles.sectionTitle}>Payment Receipt Image</h2>
            {(paymentImage || request.imageUrl) && (
              <FileThumb
                file={paymentImage}
                existingUrl={request.imageUrl}
                alt="Payment receipt"
              />
            )}
            <label htmlFor="edit-payment-receipt" style={styles.uploadBtn}>
              <FileUp size={15} />
              <span>
                {paymentImage || request.imageUrl
                  ? "Replace Payment Receipt"
                  : "Upload Payment Receipt"}
              </span>
            </label>
            <input
              id="edit-payment-receipt"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePaymentImageChange}
              style={{ display: "none" }}
            />
          </div>
        )}

        <div style={styles.actionsRow}>
          <button
            type="submit"
            disabled={saving}
            style={{
              ...styles.saveBtn,
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <Link to={`/requests/${id}`} style={styles.cancelLink}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

const styles = {
  card: {
    backgroundColor: "#ffffff",
    padding: "2rem",
    borderRadius: "14px",
    border: "1px solid #C6D6EC",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.75rem",
    marginBottom: "1.25rem",
  },
  numberPill: {
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    padding: "0.3rem 0.75rem",
    borderRadius: "8px",
    fontWeight: "700",
    fontSize: "0.9rem",
  },
  errorBox: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    borderRadius: "10px",
    padding: "0.75rem 1rem",
    marginBottom: "1rem",
    fontWeight: "600",
  },
  fieldGroup: {
    marginBottom: "1.1rem",
  },
  label: {
    display: "block",
    fontWeight: "700",
    color: "#1A3E6C",
    marginBottom: "0.35rem",
    fontSize: "0.92rem",
  },
  optionalTag: {
    fontWeight: "600",
    fontSize: "0.82rem",
    color: "#64748b",
  },
  input: {
    display: "block",
    width: "100%",
    padding: "0.72rem 0.9rem",
    border: "1.5px solid #C6D6EC",
    borderRadius: "9px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "0.95rem",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  inputDisabled: {
    backgroundColor: "#f1f5f9",
    color: "#475569",
    cursor: "not-allowed",
  },
  helpText: {
    display: "block",
    marginTop: "0.3rem",
    fontSize: "0.82rem",
    color: "#64748b",
  },
  sectionBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "1.15rem",
    marginBottom: "1.25rem",
  },
  sectionTitle: {
    margin: "0 0 0.85rem",
    fontSize: "1.05rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  fieldsStack: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  subField: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "10px",
    padding: "0.9rem 1rem",
  },
  uploadBox: {
    border: "1px dashed #3D6DA3",
    borderRadius: "8px",
    padding: "0.75rem",
    backgroundColor: "#f8fafc",
  },
  uploadActions: {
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
  removeBtn: {
    padding: "0.52rem 0.85rem",
    backgroundColor: "#ffffff",
    color: "#dc2626",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    fontSize: "0.84rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  actionsRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.9rem",
  },
  saveBtn: {
    padding: "0.75rem 1.35rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    border: "none",
    borderRadius: "9px",
    fontWeight: "700",
    fontSize: "0.95rem",
  },
  cancelLink: {
    color: "#1A3E6C",
    fontWeight: "700",
    textDecoration: "none",
  },
};
