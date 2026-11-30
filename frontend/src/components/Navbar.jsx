import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { useCart } from "../context/CartCtx";

const NAVY = "#203B5B";
const CREAM = "#F8F3EA";
const FONT =
  "'Segoe UI', 'Inter', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";

const pillBase = {
  padding: "8px 20px",
  borderRadius: "999px",
  fontWeight: "600",
  fontSize: "0.95rem",
  textDecoration: "none",
  border: "1.5px solid transparent",
  cursor: "pointer",
  transition: "all 0.2s ease",
  fontFamily: FONT,
};

const variants = {
  soft: { backgroundColor: "#ffffff", color: NAVY, borderColor: NAVY },
  softHover: { backgroundColor: CREAM },
  softActive: { backgroundColor: CREAM },
  filled: {
    backgroundColor: NAVY,
    color: "#ffffff",
    borderColor: NAVY,
    boxShadow: "0 4px 12px rgba(32, 59, 91, 0.25)",
  },
  filledHover: {
    backgroundColor: "#2B4C73",
    borderColor: "#2B4C73",
    boxShadow: "0 6px 16px rgba(32, 59, 91, 0.35)",
  },
};

function PillLink({ to, variant = "soft", children }) {
  const [hover, setHover] = useState(false);

  return (
    <NavLink
      to={to}
      end
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={({ isActive }) => ({
        ...pillBase,
        ...variants[variant],
        ...(variant === "soft" && isActive ? variants.softActive : {}),
        ...(hover ? variants[`${variant}Hover`] : {}),
      })}
    >
      {children}
    </NavLink>
  );
}

function PillButton({ onClick, children }) {
  const [hover, setHover] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...pillBase,
        ...variants.filled,
        ...(hover ? variants.filledHover : {}),
      }}
    >
      {children}
    </button>
  );
}

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const { cartCount } = useCart();

  const profilePath =
    user?.role === "admin"
      ? "/admin/profile"
      : user?.role === "staff"
      ? "/staff/profile"
      : "/profile";

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "14px 32px",
        borderBottom: "1px solid #E4E7EC",
        backgroundColor: "#ffffff",
        boxShadow: "0 2px 12px rgba(32, 59, 91, 0.08)",
      }}
    >
      <Link
        to="/"
        style={{
          fontWeight: "800",
          fontSize: "1.3rem",
          color: NAVY,
          textDecoration: "none",
          fontFamily: FONT,
        }}
      >
        UniPortal
      </Link>

      <nav
        style={{
          display: "flex",
          gap: "1.25rem",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <PillLink to="/">Home</PillLink>
        <PillLink to="/reviews">Reviews</PillLink>

        {(!user || user.role === "student") && (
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
        )}

        {user ? (
          <>
            <PillLink to={profilePath} variant="soft">
              Profile ({user.firstName})
            </PillLink>

            {user.role === "student" && (
              <PillLink to="/requests" variant="soft">
                My Requests
              </PillLink>
            )}

            {user.role === "admin" && (
              <PillLink to="/admin/create-staff" variant="soft">
                Create Staff
              </PillLink>
            )}

            <PillButton onClick={logoutUser}>Logout</PillButton>
          </>
        ) : (
          <>
            <PillLink to="/login" variant="soft">
              Student Login
            </PillLink>

            <PillLink to="/staff/login" variant="soft">
              Staff Login
            </PillLink>

            <PillLink to="/admin/login" variant="soft">
              Admin Login
            </PillLink>

            <PillLink to="/register" variant="filled">
              Register
            </PillLink>
          </>
        )}
      </nav>
    </header>
  );
}