import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAdminAuth,
  setAdminCredentials,
  clearAdminAuth,
} from "../api/apiClient";

const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    if (getAdminAuth()) navigate("/admin");
  }, [navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminCredentials(username.trim(), password);
    setStatus("Saved. Go to dashboard ✅");
    navigate("/admin");
  };

  const handleLogout = () => {
    clearAdminAuth();
    setStatus("Admin cleared.");
  };

  return (
    <main className="page">
      <div className="spread" style={{ marginBottom: 12 }}>
        <div>
          <h1 style={{ fontSize: 28, letterSpacing: "-0.02em" }}>
            Admin Login
          </h1>
          <p className="muted">
            Basic Auth (simple demo). Access the destination manager.
          </p>
        </div>
        <span className="kicker">🔐 Admin area</span>
      </div>

      <div className="auth-shell">
        <section className="auth-visual">
          <div className="shine" />
          <div className="auth-visual-inner">
            <span className="kicker">Create • Edit • Upload • Publish</span>
            <h2 style={{ fontSize: 26, letterSpacing: "-0.02em" }}>
              Destination Manager
            </h2>
            <p className="subtitle" style={{ maxWidth: "52ch" }}>
              Manage content with a modern dashboard layout and faster
              workflows.
            </p>
          </div>
        </section>

        <section className="card panel">
          <form className="form" onSubmit={handleLogin}>
            <label>
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
              />
            </label>

            <label>
              Password
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="admin123"
                type="password"
              />
            </label>

            <div className="hstack" style={{ marginTop: 6, flexWrap: "wrap" }}>
              <button className="btn-primary" type="submit">
                Login →
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={handleLogout}
              >
                Clear admin
              </button>
            </div>

            {status && <p className="status">{status}</p>}
          </form>
        </section>
      </div>
    </main>
  );
};

export default AdminLoginPage;
