import { useState } from "react";
import "./RoleLoginForm.css";

// Small drifting background orbs distributed across the #F9F3EB canvas
const BACKGROUND_ORBS = [
  { size: 46, top: "7%", left: "5%", color: "rgba(26, 62, 108, 0.07)", anim: "orbDriftA", dur: "14s", delay: "0s" },
  { size: 28, top: "18%", left: "16%", color: "rgba(61, 109, 163, 0.11)", anim: "orbDriftC", dur: "11s", delay: "-2s" },
  { size: 62, top: "62%", left: "4%", color: "rgba(198, 214, 236, 0.55)", anim: "orbDriftB", dur: "18s", delay: "-4s" },
  { size: 34, top: "84%", left: "14%", color: "rgba(26, 62, 108, 0.08)", anim: "orbDriftD", dur: "13s", delay: "-1s" },
  { size: 52, top: "10%", right: "8%", color: "rgba(198, 214, 236, 0.5)", anim: "orbDriftD", dur: "16s", delay: "-3s" },
  { size: 26, top: "28%", right: "4%", color: "rgba(61, 109, 163, 0.12)", anim: "orbDriftA", dur: "12s", delay: "-5s" },
  { size: 68, top: "74%", right: "6%", color: "rgba(26, 62, 108, 0.06)", anim: "orbDriftC", dur: "19s", delay: "-6s" },
  { size: 30, top: "88%", right: "18%", color: "rgba(61, 109, 163, 0.1)", anim: "orbDriftB", dur: "15s", delay: "-2.5s" },
  { size: 22, top: "46%", left: "2%", color: "rgba(26, 62, 108, 0.09)", anim: "orbDriftC", dur: "10s", delay: "-1.5s" },
  { size: 38, top: "48%", right: "2%", color: "rgba(198, 214, 236, 0.52)", anim: "orbDriftA", dur: "17s", delay: "-7s" },
];

export default function AuthSplitShell({
  children,
  cardMaxWidth = "960px",
  leftFlex = "1 1 48%",
  rightFlex = "1 1 52%",
  rightPadding,
  showSupportFooter = true,
}) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [showSupportHint, setShowSupportHint] = useState(false);

  const handleStageMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 18, y: ny * 14 });
  };

  const handleStageMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  return (
    <div className="uni-auth-shell">
      {BACKGROUND_ORBS.map((orb, idx) => (
        <span
          key={idx}
          className="uni-auth-orb"
          style={{
            width: `${orb.size}px`,
            height: `${orb.size}px`,
            top: orb.top,
            left: orb.left,
            right: orb.right,
            backgroundColor: orb.color,
            animation: `${orb.anim} ${orb.dur} ease-in-out ${orb.delay} infinite`,
          }}
        />
      ))}

      <div className="uni-auth-card" style={{ maxWidth: cardMaxWidth }}>
        {/* Left White Panel with Logo & Interactive Campus Illustration */}
        <div
          className="uni-auth-left"
          style={{ flex: leftFlex }}
          onMouseMove={handleStageMouseMove}
          onMouseLeave={handleStageMouseLeave}
        >
          <div style={styles.logoWrap}>
            <img
              src="/images/uniportal-logo.png"
              alt="UniPortal"
              style={styles.logoImg}
            />
          </div>

          <div className="uni-illustration-stage">
            <img
              src="/images/student-portal-base.png"
              alt="UniPortal Student Services"
              style={styles.illustrationImg}
            />

            {/* Floating Student ID Card */}
            <div
              className="uni-float-layer uni-float-id"
              title="Student ID Services"
              style={{
                transform: `translate(${parallax.x * -0.9}px, ${parallax.y * -0.9}px)`,
              }}
            >
              <div className="uni-float-id-inner">
                <svg viewBox="0 0 110 76" width="100%" height="auto" aria-hidden="true">
                  <rect
                    x="3"
                    y="3"
                    width="104"
                    height="70"
                    rx="11"
                    fill="#FFFFFF"
                    stroke="#3D6DA3"
                    strokeWidth="4.5"
                  />
                  <circle cx="29" cy="27" r="9.5" fill="#3D6DA3" />
                  <path d="M14 55 C14 43, 44 43, 44 55 Z" fill="#3D6DA3" />
                  <rect x="53" y="20" width="40" height="6" rx="3" fill="#6B98CB" />
                  <rect x="53" y="32" width="40" height="6" rx="3" fill="#6B98CB" />
                  <rect x="53" y="44" width="38" height="6" rx="3" fill="#6B98CB" />
                  <rect x="53" y="56" width="24" height="5" rx="2.5" fill="#9BBCE0" />
                </svg>
              </div>
            </div>

            {/* Floating Graduation Cap */}
            <div
              className="uni-float-layer uni-float-cap"
              title="Academic Graduation"
              style={{
                transform: `translate(${parallax.x * 1.1}px, ${parallax.y * -1.1}px)`,
              }}
            >
              <div className="uni-float-cap-inner">
                <img
                  src="/images/float-grad-cap.png"
                  alt=""
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>
            </div>

            {/* Floating Official Certificate */}
            <div
              className="uni-float-layer uni-float-cert"
              title="Official Certificates"
              style={{
                transform: `translate(${parallax.x * 0.85}px, ${parallax.y * 0.85}px)`,
              }}
            >
              <div className="uni-float-cert-inner">
                <svg viewBox="0 0 96 96" width="100%" height="auto" aria-hidden="true">
                  <rect
                    x="4"
                    y="6"
                    width="88"
                    height="74"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#3D6DA3"
                    strokeWidth="4.5"
                  />
                  <rect x="26" y="19" width="44" height="6" rx="3" fill="#6B98CB" />
                  <rect x="18" y="32" width="60" height="6" rx="3" fill="#6B98CB" />
                  <rect x="18" y="45" width="38" height="6" rx="3" fill="#6B98CB" />
                  <rect x="18" y="58" width="28" height="6" rx="3" fill="#9BBCE0" />
                  <path d="M60 66 L54 91 L64 85 L69 91 Z" fill="#1A3E6C" />
                  <path d="M72 66 L68 91 L75 85 L83 91 Z" fill="#1A3E6C" />
                  <circle cx="69" cy="61" r="14" fill="#1A3E6C" />
                  <circle cx="69" cy="61" r="9" fill="#F59E0B" />
                </svg>
              </div>
            </div>
          </div>

          <div style={styles.leftFooter}>
            © 2026 UniPortal • Student Services
          </div>

          {/* Smooth single S-curve divider filled with #F9F3EB */}
          <svg
            className="uni-auth-curve"
            viewBox="0 0 100 600"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 15 0 C 25 130, 95 230, 88 360 C 82 465, 45 540, 38 600 L 100 600 L 100 0 Z"
              fill="#F9F3EB"
            />
          </svg>
        </div>

        {/* Right Brand Cream (#F9F3EB) Form Panel */}
        <div
          className="uni-auth-right"
          style={{
            flex: rightFlex,
            ...(rightPadding ? { padding: rightPadding } : {}),
          }}
        >
          {children}

          {showSupportFooter && (
            <div style={styles.rightFooter}>
              <span>Need help? </span>
              <button
                type="button"
                onClick={() => setShowSupportHint((prev) => !prev)}
                style={styles.supportLink}
              >
                Contact Support
              </button>
              {showSupportHint && (
                <div style={styles.supportHint}>
                  Student Affairs Support: support@uniportal.edu
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  logoWrap: {
    display: "flex",
    alignItems: "center",
    position: "relative",
    zIndex: 2,
  },
  logoImg: {
    height: "42px",
    width: "auto",
    objectFit: "contain",
  },
  illustrationImg: {
    width: "100%",
    height: "auto",
    display: "block",
    objectFit: "contain",
  },
  leftFooter: {
    fontSize: "12px",
    color: "#64748b",
    fontWeight: "500",
    position: "relative",
    zIndex: 2,
  },
  rightFooter: {
    textAlign: "right",
    fontSize: "12px",
    color: "#64748b",
    marginTop: "1rem",
  },
  supportLink: {
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#1A3E6C",
    fontSize: "12px",
    fontWeight: "700",
    textDecoration: "underline",
    cursor: "pointer",
  },
  supportHint: {
    marginTop: "0.25rem",
    color: "#3D6DA3",
    fontWeight: "600",
  },
};
