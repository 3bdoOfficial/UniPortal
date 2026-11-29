

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { requestService } from "../services/requestService";

export default function RequestDetailsPage() {
  const { id } = useParams();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  if (loading) {
    return <p>Loading request details...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  if (!request) {
    return <p>Request not found.</p>;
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
      <h1 style={{ color: "#1A3E6C" }}>Request Details</h1>

      <h2>{request.serviceName}</h2>

      <p>
        <strong>Description:</strong> {request.description}
      </p>

      <p>
        <strong>Status:</strong> {request.status}
      </p>

      <p>
        <strong>Created At:</strong>{" "}
        {new Date(request.createdAt).toLocaleDateString()}
      </p>

      {request.status === "Pending" && (
        <Link
          to={`/requests/${id}/edit`}
          style={{
            display: "inline-block",
            padding: "0.7rem 1.2rem",
            backgroundColor: "#1A3E6C",
            color: "#ffffff",
            borderRadius: "6px",
            textDecoration: "none",
            fontWeight: "600",
            marginBottom: "1rem",
          }}
        >
          Edit Request
        </Link>
      )}

      <br />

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
