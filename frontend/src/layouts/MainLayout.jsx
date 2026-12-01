
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        backgroundColor: "#f8fafc",
        color: "#0f172a",
        boxSizing: "border-box",
      }}
    >
      <Navbar />

      <main
        style={{
          width: "100%",
          maxWidth: "none",
          boxSizing: "border-box",
          margin: "0",
          padding: "2rem 0",
        }}
      >
        {children}
      </main>
    </div>
  );
}
