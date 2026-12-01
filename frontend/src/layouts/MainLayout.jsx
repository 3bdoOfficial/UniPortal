
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();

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
          width: "100%",
          maxWidth: "1600px",
          boxSizing: "border-box",
          margin: "0 auto",
          padding: "2rem clamp(1rem, 3vw, 3rem)",
        }}
      >
        {children}
      </main>
    </div>
  );
}
