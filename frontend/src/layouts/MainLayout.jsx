import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();
  const isWidePage =
    pathname === "/cart" ||
    pathname === "/services" ||
    pathname.startsWith("/staff/") ||
    pathname.startsWith("/requests");

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        color: "#0f172a",
      }}
    >
      <Navbar />
      <main
        style={{
          maxWidth: isWidePage ? "1100px" : "860px",
          margin: "0 auto",
          padding: "2rem 1.25rem",
        }}
      >
        {children}
      </main>
    </div>
  );
}
