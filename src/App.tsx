import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import CredexaHome from './components/CredexaHome';
import AdminDashboard from './components/admin/AdminDashboard';
import DashboardHome from './components/admin/DashboardHome';
import Products from './components/admin/Products';
import Customers from './components/admin/Customers';
import Analytics from './components/admin/Analytics';
import Reports from './components/admin/Reports';
import TimeTravel from './components/admin/TimeTravel';
import BatchProcessing from './components/admin/BatchProcessing';

interface AuthContextType {
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string, role: 'admin' | 'customer') => void;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;
  return <>{children}</>;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Debug: log mount
  console.log('App component render - isAuthenticated=', isAuthenticated, 'isAdmin=', isAdmin);

  const handleLogin = (email: string, password: string, role: 'admin' | 'customer') => {
    setIsAuthenticated(true);
    setIsAdmin(role === 'admin');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsAdmin(false);
  };

  return (
    <>
    
      <Router>
      <AuthContext.Provider value={{ isAuthenticated, isAdmin, login: handleLogin, logout: handleLogout }}>
        <Routes>
<Route path="/" element={<CredexaHome onLogin={handleLogin} />} />

          <Route
            path="/admin/*"
            element={
              <ProtectedRoute adminOnly>
                <Routes>
                  <Route path="/" element={<AdminDashboard />}>
                    <Route index element={<DashboardHome />} />
                    <Route path="products" element={<Products />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="analytics" element={<Analytics />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="time-travel" element={<TimeTravel />} />
                    <Route path="batch-processing" element={<BatchProcessing />} />
                  </Route>
                </Routes>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthContext.Provider>
      </Router>
    </>
  );
}