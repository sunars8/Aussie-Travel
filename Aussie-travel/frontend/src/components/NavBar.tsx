// src/components/NavBar.tsx
import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  getAdminAuth,
  clearAdminAuth,
  getUserProfile,
  clearUserSession,
} from "../api/apiClient";

const NavBar: React.FC = () => {
  const navigate = useNavigate();
  const [adminOn, setAdminOn] = React.useState<boolean>(!!getAdminAuth());
  const [user, setUser] = React.useState(() => getUserProfile());

  React.useEffect(() => {
    const onStorage = () => {
      setAdminOn(!!getAdminAuth());
      setUser(getUserProfile());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const logout = () => {
    clearUserSession();
    clearAdminAuth();
    setAdminOn(false);
    setUser(null);
    navigate("/");
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <div className="hstack" style={{ gap: 14 }}>
          <Link to="/" className="nav-brand">
            <span style={{ fontSize: 18 }}>Aussie Travel Explorer</span>
            <span className="kicker">Recommended</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/destinations">Destinations</NavLink>
            <NavLink to="/account">Account</NavLink>
            <NavLink to="/admin">Admin</NavLink>
          </nav>
        </div>

        <div className="nav-right">
          <span className="nav-badge">
            {user ? `👋 ${user.name || user.username}` : "Guest"}
          </span>
          {adminOn && <span className="nav-badge">🔐 Admin</span>}

          {(user || adminOn) && (
            <button className="btn-secondary" onClick={logout}>
              Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default NavBar;
