
import { Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import StaffLoginPage from "./pages/StaffLoginPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import CreateStaffPage from "./pages/CreateStaffPage";
import ProfilePage from "./pages/ProfilePage";
import ReviewsPage from "./pages/ReviewsPage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import CartPage from "./pages/CartPage";
import ServicesPage from "./pages/ServicesPage";
import ServiceDetailsPage from "./pages/ServiceDetailsPage";
import StaffServicesPage from "./pages/StaffServicesPage";
import StaffRequestsPage from "./pages/StaffRequestsPage";
import StaffDashboardPage from "./pages/StaffDashboardPage";
import StaffAnnouncementsPage from "./pages/StaffAnnouncementsPage";
import ServiceBuilderPage from "./pages/ServiceBuilderPage";
import RequestsPage from "./pages/RequestsPage";
import RequestDetailsPage from "./pages/RequestDetailsPage";
import EditRequestPage from "./pages/EditRequestPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:id" element={<ServiceDetailsPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/cart" element={<CartPage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={["student", "staff", "admin"]}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/requests"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <RequestsPage />
            </ProtectedRoute>
          }
        />

        {/* Edit Request Route */}
        <Route
          path="/requests/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <EditRequestPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/requests/:id"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <RequestDetailsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <StaffDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/profile"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/services"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <StaffServicesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/requests"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <StaffRequestsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/announcements"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <StaffAnnouncementsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/services/new"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <ServiceBuilderPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff/services/:id/builder"
          element={
            <ProtectedRoute allowedRoles={["staff"]}>
              <ServiceBuilderPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/create-staff"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <CreateStaffPage />
            </ProtectedRoute>
          }
        />

        <Route path="/reviews" element={<ReviewsPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MainLayout>
  );
}

