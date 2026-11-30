
import { Link } from "react-router-dom";
import "./HomePage.css";

export default function HomePage() {
  const announcements = [
    {
      title: "Registration is Open",
      description:
        "Students can now register for the upcoming semester.",
      date: "University Announcement",
    },
    {
      title: "Exam Schedule",
      description:
        "Check the latest updates about examination schedules.",
      date: "Academic Affairs",
    },
    {
      title: "University Events",
      description:
        "Stay updated with the latest university events and activities.",
      date: "Student Affairs",
    },
  ];

  const services = [
    {
      icon: "📚",
      title: "Academic Services",
      description: "Access academic information and student services.",
    },
    {
      icon: "🛠️",
      title: "Maintenance",
      description: "Submit maintenance requests and follow their status.",
    },
    {
      icon: "📝",
      title: "Student Requests",
      description: "Create and manage your university requests.",
    },
    {
      icon: "🛒",
      title: "University Store",
      description: "Explore available university products and services.",
    },
  ];

  return (
    <div className="home-page">

      {/* Welcome Section */}
      <section className="welcome-section">

        <div className="welcome-content">
          <span className="welcome-label">WELCOME TO UNIPORTAL</span>

          <h1>
            Your University,
            <br />
            Your Digital Campus
          </h1>

          <p>
            Welcome to UniPortal! Your central place to access
            university services, announcements, and student requests.
          </p>

          <Link to="/cart" className="explore-button">
            Explore Services
          </Link>
        </div>

        <div className="welcome-image">
          <img
            src="/images/university.jpg"
            alt="University Building"
          />
        </div>

      </section>

      {/* Announcements Section */}
      <section className="home-section">

        <div className="section-heading">
          <div>
            <span className="section-label">STAY UPDATED</span>
            <h2>Latest Announcements</h2>
          </div>
        </div>

        <div className="announcements-grid">

          {announcements.map((item, index) => (
            <div className="announcement-card" key={index}>

              <div className="announcement-icon">📢</div>

              <span className="announcement-date">
                {item.date}
              </span>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

            </div>
          ))}

        </div>

      </section>

      {/* Popular Services Section */}
      <section className="home-section" id="services">

        <div className="section-heading">
          <div>
            <span className="section-label">WHAT YOU NEED</span>
            <h2>Popular Services</h2>
          </div>

          <Link to="/cart" className="view-all">
            View All Services →
          </Link>
        </div>

        <div className="services-grid">

          {services.map((service, index) => (
            <div className="service-card" key={index}>

              <div className="service-icon">
                {service.icon}
              </div>

              <h3>{service.title}</h3>

              <p>{service.description}</p>

              <Link to="/cart" className="service-link">
                Explore Service →
              </Link>

            </div>
          ))}

        </div>

      </section>

      {/* Footer */}
      <footer className="home-footer">
        <h3>UniPortal</h3>
        <p>Your University Services in One Place.</p>
        <span>© 2026 UniPortal. All Rights Reserved.</span>
      </footer>

    </div>
  );
}
