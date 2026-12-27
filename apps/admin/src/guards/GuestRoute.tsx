import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@shared/context/AuthContext";
import { canAccess } from "../utils/permissions";

const GuestRoute: React.FC = () => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "Manrope, sans-serif",
          color: "#ec1380",
        }}
      >
        Cargando...
      </div>
    );
  }

  // Sin acceso al panel se queda en el login: AdminRoute lo regresaría aquí sin fin.
  const canEnterPanel = canAccess(user, {
    permissions: "panel.admin.access",
  });

  if (isAuthenticated && user && canEnterPanel) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default GuestRoute;
