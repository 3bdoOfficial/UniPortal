
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { useCart } from "../context/CartCtx";

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const { cartCount } = useCart();

  const linkStyle = {
    color: "#1A3E6C",
    textDecoration: "none",
    fontWeight: "700",
  };

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "1rem 2rem",
        borderBottom: "1px solid #C6D6EC",
        backgroundColor: "#ffffff",
      }}
    >
      <Link
        to="/"
        style={{
          fontWeight: "800",
          fontSize: "1.2rem",
          color: "#1A3E6C",
          textDecoration: "none",
        }}
      >
        UniPortal
      </Link>

      <nav style={{ display: "flex", gap: "1.25rem", alignItems: "center" }}>
        <Link to="/" style={linkStyle}>
          Home
        </Link>

        <Link
          to="/cart"
          aria-label={`Service Cart (${cartCount} selected)`}
          title="Selected Services Cart"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
            padding: "0.35rem 0.65rem",
            borderRadius: "8px",
            border: "1px solid #C6D6EC",
            backgroundColor: "#F9F3EB",
            color: "#1A3E6C",
            textDecoration: "none",
            fontWeight: "700",
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          <span>Cart</span>
          <span
            style={{
              minWidth: "20px",
              height: "20px",
              padding: "0 6px",
              borderRadius: "999px",
              backgroundColor: cartCount > 0 ? "#1A3E6C" : "#94a3b8",
              color: "#ffffff",
              fontSize: "0.75rem",
              fontWeight: "700",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {cartCount}
          </span>
        </Link>

        {user ? (
          <>
            <Link to="/orders" style={linkStyle}>
              Orders
            </Link>

            <Link to="/profile" style={linkStyle}>
              Profile ({user.firstName})
            </Link>

            <button
              onClick={logoutUser}
              style={{
                padding: "0.35rem 0.75rem",
                backgroundColor: "#1A3E6C",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={linkStyle}>
              Login
            </Link>

            <Link to="/register" style={linkStyle}>
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
