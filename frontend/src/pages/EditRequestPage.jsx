

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { requestService } from "../services/requestService";

export default function EditRequestPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    serviceName: "",
    description: "",
  });

  const [originalData, setOriginalData] = useState({
    serviceName: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        const response = await requestService.getRequestById(id);
        const request = response.data;

        const initialData = {
          serviceName: request.serviceName,
          description: request.description,
        };

        setFormData(initialData);
        setOriginalData(initialData);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load request."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRequest();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.serviceName.trim().length < 3) {
      setError("Service name must be at least 3 characters.");
      return;
    }

    if (formData.description.trim().length < 10) {
      setError("Description must be at least 10 characters.");
      return;
    }

    // Check if the student changed any field
    const hasChanges =
      formData.serviceName.trim() !== originalData.serviceName.trim() ||
      formData.description.trim() !== originalData.description.trim();

    if (!hasChanges) {
      setError("No changes detected. Please edit at least one field.");
      return;
    }

    try {
      setSaving(true);

      await requestService.updateRequest(id, {
        serviceName: formData.serviceName.trim(),
        description: formData.description.trim(),
      });

      navigate(`/requests/${id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update request."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading request...</p>;
  }

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        padding: "2rem",
        borderRadius: "10px",
        border: "1px solid #C6D6EC",
      }}
    >
      <h1 style={{ color: "#1A3E6C" }}>Update Request</h1>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "1rem" }}>
          <label>Service Name</label>
          <input
            type="text"
            name="serviceName"
            value={formData.serviceName}
            onChange={handleChange}
            required
            minLength={3}
            maxLength={100}
            style={{
              display: "block",
              width: "100%",
              padding: "0.75rem",
              marginTop: "0.4rem",
              border: "1px solid #C6D6EC",
              borderRadius: "6px",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            minLength={10}
            maxLength={1000}
            rows={5}
            style={{
              display: "block",
              width: "100%",
              padding: "0.75rem",
              marginTop: "0.4rem",
              border: "1px solid #C6D6EC",
              borderRadius: "6px",
              boxSizing: "border-box",
            }}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: "0.7rem 1.2rem",
            backgroundColor: "#1A3E6C",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: saving ? "not-allowed" : "pointer",
            marginRight: "0.75rem",
          }}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>

        <Link
          to={`/requests/${id}`}
          style={{
            color: "#1A3E6C",
            fontWeight: "700",
            textDecoration: "none",
          }}
        >
          Cancel
        </Link>
      </form>
    </div>
  );
}
