
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  CalendarDays,
  GraduationCap,
  UserRound,
  Megaphone,
  Star,
  BookOpen,
  Wrench,
  ClipboardList,
  ShoppingCart,
  History,
  LayoutGrid,
} from "lucide-react";
import { announcementService } from "../services/announcementService";

import "./HomePage.css";

const formatShortDate = (isoString) => {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
};

export default function HomePage() {
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);
  const [announcementsError, setAnnouncementsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadLatestAnnouncements = async () => {
      try {
        const res = await announcementService.getAnnouncements({ limit: 3 });
        if (!cancelled) {
          setAnnouncements(Array.isArray(res?.data) ? res.data : []);
        }
      } catch {
        if (!cancelled) {
          setAnnouncementsError(true);
        }
      } finally {
        if (!cancelled) {
          setAnnouncementsLoading(false);
        }
      }
    };
    loadLatestAnnouncements();
    return () => {
      cancelled = true;
    };
  }, []);

  const services = [
    {
      icon: BookOpen,
      title: "Academic Services",
      description: "Access academic information and student services.",
      link: "/services?category=Academic+Services",
    },
    {
      icon: Wrench,
      title: "Maintenance",
      description: "Submit maintenance requests and follow their status.",
      link: "/services?category=Maintenance",
    },
    {
      icon: ClipboardList,
      title: "Student Requests",
      description: "Create and manage your university requests.",
      link: "/services",
    },
    {
      icon: ShoppingCart,
      title: "University Store",
      description: "Explore available university products and services.",
      link: "/services?category=University+Store",
    },
  ];

  const quickAccess = [
    {
      icon: FileText,
      title: "My Requests",
      description: "Track your requests",
      link: "/requests",
    },
    {
      icon: CalendarDays,
      title: "Student Services",
      description: "Explore services",
      link: "/services",
    },
    {
      icon: GraduationCap,
      title: "Explore Services",
      description: "Find what you need",
      link: "/services",
    },
    {
      icon: UserRound,
      title: "My Profile",
      description: "Manage your account",
      link: "/profile",
    },
  ];

  return (
    <div className="home-page">

      {/* Welcome Section */}
      <section className="welcome-section">

        <div className="welcome-content">
          <span className="welcome-label">
            WELCOME TO UNIPORTAL
          </span>

          <h1>
            Your University,
            <br />
            One Portal.
          </h1>

          <p>
            Access university services, track your requests,
            and stay updated with the latest news.
          </p>

          <Link to="/services" className="explore-button">
            Explore Services →
          </Link>
        </div>

        <div className="welcome-image">
          <img
            src="/images/university.jpg"
            alt="University Building"
          />
        </div>

      </section>

      {/* Quick Access Section */}
      <section className="home-section">

        <div className="section-heading">
          <h2>
            <LayoutGrid size={23} />
            Quick Access
          </h2>

          <Link to="/services" className="view-all">
            View All →
          </Link>
        </div>

        <div className="quick-access-grid">

          {quickAccess.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                to={item.link}
                className="quick-access-card"
                key={item.title}
              >
                <div className="quick-access-icon">
                  <Icon size={29} strokeWidth={1.8} />
                </div>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </Link>
            );
          })}

        </div>

      </section>

      {/* Dashboard Sections */}
      <div className="home-dashboard">

        {/* Announcements */}
        <section className="dashboard-card announcements-card">

          <div className="section-heading">
            <h2>
              <Megaphone size={21} />
              Latest Announcements
            </h2>

            <Link to="/announcements" className="view-all">
              View All →
            </Link>
          </div>

          <div className="announcements-list">

            {announcementsLoading ? (
              <p style={{ color: "#3D6DA3", fontSize: "13.5px", margin: "8px 0" }}>
                Loading latest announcements...
              </p>
            ) : announcementsError ? (
              <p style={{ color: "#991b1b", fontSize: "13.5px", margin: "8px 0" }}>
                Could not load announcements right now.
              </p>
            ) : announcements.length === 0 ? (
              <p style={{ color: "#3D6DA3", fontSize: "13.5px", margin: "8px 0" }}>
                No announcements have been published yet.
              </p>
            ) : (
              announcements.map((item) => {
                const snippet =
                  item.content?.length > 105
                    ? `${item.content.slice(0, 105).trim()}...`
                    : item.content;

                return (
                  <Link
                    to="/announcements"
                    className="announcement-item"
                    key={item._id}
                    style={{ textDecoration: "none" }}
                  >
                    <span className="announcement-dot"></span>

                    <div className="announcement-content">
                      <h3>{item.title}</h3>
                      <p>{snippet}</p>
                    </div>

                    <span className="announcement-date">
                      {item.category}
                      {item.createdAt
                        ? ` • ${formatShortDate(item.createdAt)}`
                        : ""}
                    </span>
                  </Link>
                );
              })
            )}

          </div>

        </section>

        {/* Popular Services */}
        <section className="dashboard-card popular-services-card">

          <div className="section-heading">
            <h2>
              <Star size={21} />
              Popular Services
            </h2>

            <Link to="/services" className="view-all">
              View All →
            </Link>
          </div>

          <div className="services-grid">

            {services.map((service, index) => {
              const Icon = service.icon;

              return (
                <Link
                  to={service.link}
                  className="service-card"
                  key={index}
                >
                  <div className="service-icon">
                    <Icon size={27} strokeWidth={1.8} />
                  </div>

                  <h3>{service.title}</h3>

                  <p>{service.description}</p>
                </Link>
              );
            })}

          </div>

        </section>

        {/* Recent Requests */}
        <section className="recent-requests-card">

          <h2>
            <History size={22} />
            My Recent Requests
          </h2>

          <div className="recent-requests-content">

            <div className="recent-request-icon">
              <ClipboardList size={42} strokeWidth={1.6} />
            </div>

            <h3>Track Your Requests</h3>

            <p>
              View your submitted university requests
              and follow their status.
            </p>

            <Link to="/requests" className="requests-button">
              View All Requests →
            </Link>

          </div>

        </section>

      </div>

      {/* Footer */}
      <footer className="home-footer">

        <div className="footer-brand">
          <h3>
            <GraduationCap size={25} />
            UniPortal
          </h3>

          <p>Your University Services in One Place.</p>
        </div>

        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/services">Services</Link>
          <Link to="/requests">Requests</Link>
          <Link to="/profile">Profile</Link>
        </div>

        <span className="footer-copyright">
          © 2026 UniPortal. All Rights Reserved.
        </span>

      </footer>

    </div>
  );
}
