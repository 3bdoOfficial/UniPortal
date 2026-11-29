import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { orderService } from "../services/orderService";

const STATUS_STYLES = {
  Pending: { bg: "#fef3c7", color: "#92400e", border: "#fde68a" },
  "In Review": { bg: "#dbeafe", color: "#1e40af", border: "#bfdbfe" },
  Approved: { bg: "#d1fae5", color: "#065f46", border: "#a7f3d0" },
  Completed: { bg: "#ecfdf5", color: "#047857", border: "#6ee7b7" },
  Rejected: { bg: "#fee2e2", color: "#991b1b", border: "#fecaca" },
};

const formatOrderDate = (isoString) => {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return isoString;
  }
};

export default function OrdersPage() {
  const { user } = useAuth();
  const location = useLocation();
  const justSubmitted = location.state?.justSubmitted || false;
  const submittedOrderNumber = location.state?.orderNumber || "";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    orderService
      .getMyOrders()
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data?.orders) ? data.orders : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not load your orders. Make sure the backend server is running.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          My Orders{" "}
          <span style={styles.titleCount}>({orders.length})</span>
        </h1>
        <p style={styles.subtitle}>
          Service requests submitted by <strong>{user?.email}</strong>
        </p>
      </div>

      {justSubmitted && (
        <div style={styles.successBanner}>
          ✓ Your request{" "}
          {submittedOrderNumber ? <strong>#{submittedOrderNumber}</strong> : ""}{" "}
          has been submitted and saved to the database!
        </div>
      )}

      {loading ? (
        <div style={styles.stateCard}>Loading your orders...</div>
      ) : error ? (
        <div style={styles.errorCard}>{error}</div>
      ) : orders.length === 0 ? (
        <div style={styles.emptyCard}>
          <h2 style={styles.emptyTitle}>No submitted orders yet</h2>
          <p style={styles.emptyText}>
            When you add services to your cart and click <strong>Submit</strong>,
            your requests and their status will appear here.
          </p>
          <Link to="/cart" style={styles.primaryBtn}>
            Go to Cart
          </Link>
        </div>
      ) : (
        <div style={styles.ordersList}>
          {orders.map((order) => {
            const statusStyle = STATUS_STYLES[order.status] || STATUS_STYLES.Pending;
            const totalFee = Number(order.totalFee) || 0;

            return (
              <article key={order._id || order.orderNumber} style={styles.orderCard}>
                <div style={styles.orderTop}>
                  <div>
                    <h2 style={styles.orderNumber}>
                      Order #{order.orderNumber}
                    </h2>
                    <p style={styles.orderMeta}>
                      Submitted on {formatOrderDate(order.createdAt)}
                      {order.studentId ? ` • Student ID: ${order.studentId}` : ""}
                    </p>
                  </div>

                  <span
                    style={{
                      ...styles.statusBadge,
                      backgroundColor: statusStyle.bg,
                      color: statusStyle.color,
                      borderColor: statusStyle.border,
                    }}
                  >
                    {order.status}
                  </span>
                </div>

                <div style={styles.servicesBox}>
                  {order.services?.map((srv, idx) => {
                    const fee = Number(srv.fee) || 0;
                    return (
                      <div
                        key={`${srv.serviceId}-${idx}`}
                        style={{
                          ...styles.serviceRow,
                          borderBottom:
                            idx === order.services.length - 1
                              ? "none"
                              : "1px solid #e2e8f0",
                        }}
                      >
                        <div>
                          <div style={styles.serviceName}>{srv.title}</div>
                          <div style={styles.serviceSub}>
                            {srv.category ? srv.category : "University Service"}
                            {srv.processingTime
                              ? ` • Ready in ${srv.processingTime}`
                              : ""}
                          </div>
                        </div>

                        <div style={styles.serviceFee}>
                          {fee > 0 ? `EGP ${fee.toFixed(2)}` : "FREE"}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={styles.orderFooter}>
                  <span style={styles.footerCount}>
                    {order.services?.length || 0}{" "}
                    {order.services?.length === 1 ? "service" : "services"}
                  </span>
                  <span style={styles.footerTotal}>
                    Total: {totalFee > 0 ? `EGP ${totalFee.toFixed(2)}` : "FREE"}
                  </span>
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
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    marginBottom: "1.5rem",
  },
  title: {
    margin: 0,
    fontSize: "1.9rem",
    fontWeight: "800",
    color: "#1A3E6C",
    letterSpacing: "-0.02em",
  },
  titleCount: {
    fontWeight: "600",
    fontSize: "1.25rem",
    color: "#3D6DA3",
  },
  subtitle: {
    margin: "0.45rem 0 0",
    color: "#3D6DA3",
    fontSize: "1rem",
    fontWeight: "500",
  },
  successBanner: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #10b981",
    color: "#065f46",
    borderRadius: "12px",
    padding: "0.95rem 1.2rem",
    marginBottom: "1.25rem",
    fontSize: "0.98rem",
    fontWeight: "600",
  },
  stateCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "2.25rem",
    textAlign: "center",
    color: "#3D6DA3",
    fontWeight: "600",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "14px",
    padding: "1.25rem",
    color: "#991b1b",
    fontWeight: "600",
  },
  emptyCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "3rem 1.75rem",
    textAlign: "center",
  },
  emptyTitle: {
    margin: "0 0 0.5rem",
    color: "#1A3E6C",
    fontSize: "1.3rem",
    fontWeight: "800",
  },
  emptyText: {
    margin: "0 auto 1.5rem",
    maxWidth: "460px",
    color: "#475569",
    fontSize: "1rem",
    lineHeight: 1.55,
  },
  primaryBtn: {
    display: "inline-block",
    padding: "0.75rem 1.4rem",
    backgroundColor: "#1A3E6C",
    color: "#ffffff",
    textDecoration: "none",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "0.95rem",
  },
  ordersList: {
    display: "flex",
    flexDirection: "column",
    gap: "1.15rem",
  },
  orderCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #C6D6EC",
    borderRadius: "14px",
    padding: "1.4rem 1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  orderTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  orderNumber: {
    margin: 0,
    fontSize: "1.18rem",
    fontWeight: "800",
    color: "#1A3E6C",
  },
  orderMeta: {
    margin: "0.25rem 0 0",
    fontSize: "0.88rem",
    color: "#64748b",
    fontWeight: "500",
  },
  statusBadge: {
    padding: "0.35rem 0.85rem",
    borderRadius: "999px",
    border: "1px solid",
    fontSize: "0.85rem",
    fontWeight: "700",
  },
  servicesBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "0.25rem 1rem",
  },
  serviceRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    padding: "0.75rem 0",
  },
  serviceName: {
    fontWeight: "700",
    color: "#1A3E6C",
    fontSize: "0.98rem",
  },
  serviceSub: {
    fontSize: "0.85rem",
    color: "#64748b",
    marginTop: "0.15rem",
  },
  serviceFee: {
    fontWeight: "700",
    color: "#1A3E6C",
    fontSize: "0.95rem",
    whiteSpace: "nowrap",
  },
  orderFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: "0.25rem",
  },
  footerCount: {
    fontSize: "0.92rem",
    color: "#3D6DA3",
    fontWeight: "600",
  },
  footerTotal: {
    fontSize: "1.1rem",
    color: "#1A3E6C",
    fontWeight: "800",
  },
};
