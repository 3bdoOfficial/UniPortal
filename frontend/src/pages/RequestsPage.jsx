

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { requestService } from "../services/requestService";

export default function RequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await requestService.getMyRequests();
        setRequests(response.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load requests."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  if (loading) {
    return <p>Loading requests...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  return (
    <div>
      <h1>My Service Requests</h1>
      <p>View and manage your service requests.</p>

      {requests.length === 0 ? (
        <p>No requests found.</p>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {requests.map((request) => (
            <Link
              key={request._id}
              to={`/requests/${request._id}`}
              style={{
                display: "block",
                padding: "20px",
                backgroundColor: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                color: "#0f172a",
                textDecoration: "none",
              }}
            >
              <h3>{request.serviceName}</h3>

             <p>
                 {request.description.length > 50
                 ? request.description.substring(0, 50) + "..."
                 : request.description}
            </p>

              <strong>Status: {request.status}</strong>

              <p style={{ color: "#1A3E6C" }}>
                View Details →
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
