import React, { useEffect, useState } from "react";
import {
  api,
  clearUserSession,
  getUserProfile,
  getUserToken,
  setUserSession,
} from "../api/apiClient";

const AccountPage: React.FC = () => {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string>("");
  const [profile, setProfile] = useState(() => getUserProfile());

  useEffect(() => {
    setProfile(getUserProfile());
  }, []);

  const loggedIn = !!getUserToken() && !!profile;

  const onLogout = () => {
    clearUserSession();
    setProfile(null);
    setStatus("Logged out.");
  };

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("Logging in...");
    try {
      const res = await api.login({ username: username.trim(), password });
      setUserSession(res.token, res.user);
      setProfile(res.user);
      setStatus("Logged in ✅");
    } catch (err: any) {
      setStatus(err?.message || "Login failed");
    }
  };

  const onSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("Creating account...");
    try {
      await api.signup({
        username: username.trim(),
        password,
        name: name.trim(),
      });
      setStatus("Account created ✅ Now login.");
      setMode("login");
    } catch (err: any) {
      setStatus(err?.message || "Signup failed");
    }
  };

  return (
    <main className="page">
      <div className="spread" style={{ marginBottom: 12 }}>
        <div>
          <h1 style={{ fontSize: 28, letterSpacing: "-0.02em" }}>Account</h1>
          <p className="muted">
            Login to post comments and personalise your experience.
          </p>
        </div>
        <span className="kicker">🔒 Simple auth (no Cognito)</span>
      </div>

      <div className="auth-shell">
        <section className="auth-visual">
          <div className="shine" />
          <div className="auth-visual-inner">
            {/* <span className="kicker">Modern • Fast • Clean UI</span> */}
            <h2 style={{ fontSize: 26, letterSpacing: "-0.02em" }}>
              Travel planning, but nicer ✨
            </h2>
            <p className="subtitle" style={{ maxWidth: "52ch" }}>
              Create an account to share tips, post comments, and keep the
              community helpful.
            </p>
          </div>
        </section>

        <section className="card panel">
          {loggedIn ? (
            <>
              <span className="kicker">✅ Signed in</span>
              <h2 style={{ fontSize: 22, marginTop: 10 }}>
                👋 Hi, {profile?.name || profile?.username}
              </h2>
              <p className="muted">
                You can now post comments on destinations.
              </p>

              <div className="hstack" style={{ marginTop: 14 }}>
                <button className="btn-secondary" onClick={onLogout}>
                  Logout
                </button>
              </div>

              {status && <p className="status">{status}</p>}
            </>
          ) : (
            <>
              <div className="spread" style={{ marginBottom: 10 }}>
                <span className="kicker">Welcome</span>
                <div className="hstack">
                  <button
                    className={
                      mode === "login" ? "btn-primary" : "btn-secondary"
                    }
                    onClick={() => setMode("login")}
                    type="button"
                  >
                    Login
                  </button>
                  <button
                    className={
                      mode === "signup" ? "btn-primary" : "btn-secondary"
                    }
                    onClick={() => setMode("signup")}
                    type="button"
                  >
                    Sign up
                  </button>
                </div>
              </div>

              <form
                className="form"
                onSubmit={mode === "login" ? onLogin : onSignup}
              >
                <label>
                  Username
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="bond007"
                    autoComplete="username"
                  />
                </label>

                {mode === "signup" && (
                  <label>
                    Display name (optional)
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="James Bond"
                    />
                  </label>
                )}

                <label>
                  Password
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                  />
                </label>

                <button className="btn-primary" type="submit">
                  {mode === "login" ? "Login" : "Create account"}
                </button>

                {status && <p className="status">{status}</p>}
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default AccountPage;
