import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { BiAuthProvider } from "./context/BiAuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import RbnbDashboard from "./pages/modules/RbnbDashboard";
import DdstockDashboard from "./pages/modules/DdstockDashboard";
import DdmaintotoDashboard from "./pages/modules/DdmaintotoDashboard";
import VentesCommandesDashboard from "./pages/modules/VentesCommandesDashboard";
import UsineDashboard from "./pages/modules/UsineDashboard";

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BiAuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Overview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rbnb"
                element={
                  <ProtectedRoute>
                    <RbnbDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ddstock"
                element={
                  <ProtectedRoute>
                    <DdstockDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ddmaintoto"
                element={
                  <ProtectedRoute>
                    <DdmaintotoDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytiques/ventes-commandes"
                element={
                  <ProtectedRoute source="bi">
                    <VentesCommandesDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytiques/usine"
                element={
                  <ProtectedRoute source="bi">
                    <UsineDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </BiAuthProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
