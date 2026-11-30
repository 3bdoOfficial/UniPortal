
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";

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

      <nav style={{ display: "flex", gap: "10px", alignItems: "center" }}>
        <PillLink to="/">Home</PillLink>
        <PillLink to="/reviews">Reviews</PillLink>

        {user ? (
          <>
            <PillLink to="/profile" variant="soft">
              Profile ({user.firstName})
            </PillLink>
            <PillButton onClick={logoutUser}>Logout</PillButton>
          </>
        ) : (
          <>
            <PillLink to="/login" variant="soft">
              Login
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