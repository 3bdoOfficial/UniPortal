import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();
  const isWidePage = pathname === "/cart" || pathname.startsWith("/requests");
  const isFullBleedAuth =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/staff/login" ||
    pathname === "/admin/login";

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: isFullBleedAuth ? "#F9F3EB" : "#f8fafc",
        color: "#0f172a",
      }}
    >
      <Navbar />
      <main
        style={{
          maxWidth: isFullBleedAuth ? "100%" : isWidePage ? "1100px" : "860px",
          margin: isFullBleedAuth ? 0 : "0 auto",
          padding: isFullBleedAuth ? 0 : "2rem 1.25rem",
        }}
      >
        {children}
      </main>
    </div>
  );
}
