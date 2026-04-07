// ============================================================
// FILE: frontend/src/App.jsx
// Root component — handles routing and auth state
// ============================================================

import { useState, useEffect } from "react";
import Login      from "./pages/Login";
import Dashboard  from "./pages/Dashboard";

export default function App() {
  const [token, setToken] = useState(null);
  const [user,  setUser]  = useState(null);

  // Restore session from memory (NOT localStorage — security)
  useEffect(() => {
    // Session is in-memory only — clears on refresh for security
    // In production, use httpOnly cookies instead
  }, []);

  const handleLogin = (token, user) => {
    setToken(token);
    setUser(user);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return <Dashboard token={token} user={user} onLogout={handleLogout} />;
}