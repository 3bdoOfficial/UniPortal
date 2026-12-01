
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { requestService } from "../services/requestService";

const resolveImageUrl = (imageUrl) => {
  if (!imageUrl) return "";
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;

  const apiBase = api.defaults.baseURL || "http://localhost:5000/api";
  const backendOrigin = apiBase.replace(/\/api\/?$/, "");
  const normalizedPath = imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;

  return `${backendOrigin}${normalizedPath}`;
};

const STATUS_STYLES = {
  Pending: { bg: "#fef3c7", color: "#92400e", border: "#fde68a" },
  "In Review": { bg: "#dbeafe", color: "#1e40af", border: "#bfdbfe" },
  Approved: { bg: "#d1fae5", color: "#065f46", border: "#a7f3d0" },
  Completed: { bg: "#ecfdf5", color: "#047857", border: "#6ee7b7" },
  Rejected: { bg: "#fee2e2", color: "#991b1b", border: "#fecaca" },
  Cancelled: { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
};

export default function RequestDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        const response = await requestService.getRequestById(id);
        setRequest(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load request details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRequest();
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    setActionError("");

    try {
      await requestService.deleteRequest(id);
      navigate("/requests");
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to delete request."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <p>Loading request details...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  if (!request) {
    return <p>Request not found.</p>;
  }

  const services = Array.isArray(request.services) ? request.services : [];
  const totalFee = Number(request.totalFee) || 0;
  const statusStyle = STATUS_STYLES[request.status] || STATUS_STYLES.Pending;
  const uploadedImageUrl = resolveImageUrl(request.imageUrl);

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        padding: "2rem",
        borderRadius: "14px",
        border: "1px solid #C6D6EC",
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <h1 style={{ margin: 0, color: "#1A3E6C" }}>
          Request Details
        </h1>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {request.requestNumber && (
            <span
              style={{
                backgroundColor: "#F9F3EB",
                color: "#1A3E6C",
                border: "1px solid #C6D6EC",
                padding: "0.3rem 0.75rem",
                borderRadius: "8px",
                fontWeight: "700",
                fontSize: "0.9rem",
              }}
            >
              #{request.requestNumber}
            </span>
          )}

          <span
            style={{
              backgroundColor: statusStyle.bg,
              color: statusStyle.color,
              border: `1px solid ${statusStyle.border}`,
              padding: "0.3rem 0.85rem",
              borderRadius: "999px",
              fontWeight: "700",
              fontSize: "0.85rem",
            }}
          >
            {request.status}
          </span>
        </div>
      </div>

      <h2 style={{ color: "#1A3E6C", marginTop: 0 }}>
        {request.serviceName}
      </h2>

      <p>
        <strong>Description:</strong> {request.description}
      </p>

      <p>
        <strong>Created At:</strong>{" "}
        {new Date(request.createdAt).toLocaleString()}
      </p>

      {services.length > 0 && (
        <div
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "1rem 1.25rem",
            margin: "1.25rem 0",
          }}
        >
          <h3 style={{ margin: "0 0 0.75rem", color: "#1A3E6C" }}>
            Included Services ({services.length})
          </h3>

          {services.map((srv, idx) => {
            const fee = Number(srv.fee) || 0;

            return (
              <div
                key={`${srv.serviceId}-${idx}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.6rem 0",
                  borderBottom:
                    idx === services.length - 1
                      ? "none"
                      : "1px solid #e2e8f0",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "700", color: "#1A3E6C" }}>
                    {srv.title}
                  </div>

                  <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                    {srv.category || "University Service"}
                    {srv.processingTime
                      ? ` • Ready in ${srv.processingTime}`
                      : ""}
                  </div>

                  {srv.description && (
                    <p>
                      <strong>Description:</strong> {srv.description}
                    </p>
                  )}

                  {srv.requirements?.length > 0 && (
                    <div>
                      <strong>Requirements:</strong>
                      <ul>
                        {srv.requirements.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {srv.requiredDocuments?.length > 0 && (
                    <div>
                      <strong>Required Documents:</strong>
                      <ul>
                        {srv.requiredDocuments.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <strong style={{ color: "#1A3E6C" }}>
                  {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                </strong>
              </div>
            );
          })}

          <div
            style={{
              marginTop: "0.75rem",
              paddingTop: "0.75rem",
              borderTop: "1px dashed #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              fontWeight: "800",
              color: "#1A3E6C",
            }}
          >
            <span>Total Fee</span>
            <span>
              {totalFee > 0 ? `EGP ${totalFee.toFixed(2)}` : "FREE"}
            </span>
          </div>
        </div>
      )}

      {uploadedImageUrl && (
        <div
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "1rem 1.25rem",
            margin: "1.25rem 0",
          }}
        >
          <h3 style={{ margin: "0 0 0.75rem", color: "#1A3E6C" }}>
            Attached Image
          </h3>

          <img
            src={uploadedImageUrl}
            alt="Uploaded request attachment"
            style={{
              display: "block",
              maxWidth: "100%",
              maxHeight: "360px",
              objectFit: "contain",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
            }}
          />
        </div>
      )}

      {actionError && (
        <p style={{ color: "#b91c1c", fontWeight: "600" }}>
          {actionError}
        </p>
      )}

      {request.status === "Pending" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
            marginBottom: "1.25rem",
          }}
        >
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              style={{
                padding: "0.65rem 1.2rem",
                backgroundColor: "#fef2f2",
                color: "#b91c1c",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Delete Request
            </button>
          ) : (
            <>
              <span style={{ color: "#991b1b", fontWeight: "600" }}>
                Are you sure you want to delete this request?
              </span>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  padding: "0.6rem 1.1rem",
                  backgroundColor: "#dc2626",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "700",
                  cursor: deleting ? "not-allowed" : "pointer",
                  opacity: deleting ? 0.7 : 1,
                }}
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>

              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                style={{
                  padding: "0.6rem 1.1rem",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                No, Keep Request
              </button>
            </>
          )}

          {/* Edit Request button - visible only when status is Pending */}
          <Link
            to={`/requests/${id}/edit`}
            style={{
              marginLeft: "auto",
              padding: "0.65rem 1.2rem",
              backgroundColor: STATUS_STYLES.Pending.bg,
              color: STATUS_STYLES.Pending.color,
              border: `1px solid ${STATUS_STYLES.Pending.border}`,
              borderRadius: "8px",
              fontWeight: "700",
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            Edit Request
          </Link>
        </div>
      )}

      <Link
        to="/requests"
        style={{
          color: "#1A3E6C",
          fontWeight: "700",
          textDecoration: "none",
        }}
      >
        ← Back to My Requests
      </Link>
    </div>
  );
}

