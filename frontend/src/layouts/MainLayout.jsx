
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();

  const isHomePage = pathname === "/";
const isFullWidthPage =
    pathname === "/profile" ||
    pathname === "/admin/profile" ||
    pathname === "/staff/profile" ||
    pathname === "/staff/dashboard" ||
    pathname === "/services" ||
    pathname === "/reviews" ||
    pathname.startsWith("/requests");

  const isWidePage =
    pathname === "/cart" ||
    pathname === "/announcements" ||
    pathname.startsWith("/staff/");
  const isFullBleedAuth =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/staff/login" ||
    pathname === "/admin/login";

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        backgroundColor: isFullBleedAuth ? "#F9F3EB" : "#f8fafc",
        color: "#0f172a",
        boxSizing: "border-box",
      }}
    >
      <Navbar />

      <main
        style={{
          width: "100%",
          maxWidth:
            isFullBleedAuth || isHomePage || isFullWidthPage
              ? "none"
              : isWidePage
                ? "1100px"
                : "860px",
          boxSizing: "border-box",
          margin:
            isFullBleedAuth || isHomePage || isFullWidthPage
              ? 0
              : "0 auto",
          padding: isFullBleedAuth
            ? 0
            : isHomePage || isFullWidthPage
              ? "1.25rem"
              : "2rem 1.25rem",
        }}
      >
        {children}
      </main>
    </div>
  );
}
