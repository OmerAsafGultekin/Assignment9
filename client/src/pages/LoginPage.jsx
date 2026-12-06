import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
  const { token, login, register, sessionMessage, clearSessionMessage } =
    useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const from =
    (location.state?.from?.pathname || "/") +
    (location.state?.from?.search || "");

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errorDetails, setErrorDetails] = useState([]);

  if (token) {
    return <Navigate to={from} replace />;
  }

  const handleToggleMode = () => {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setError("");
    setErrorDetails([]);
    clearSessionMessage();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setErrorDetails([]);
    clearSessionMessage();
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Authentication failed");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-container" style={{ maxWidth: "460px", marginTop: "3rem" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1>Reading List</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "0.25rem" }}>
          {mode === "login"
            ? "Sign in to manage your personal reading list"
            : "Create an account to start your reading list"}
        </p>
      </header>

      {sessionMessage && (
        <div className="status-message error" role="alert" style={{ marginBottom: "1rem" }}>
          <p>{sessionMessage}</p>
        </div>
      )}

      {error && (
        <div className="status-message error" role="alert" style={{ marginBottom: "1rem" }}>
          <p>
            <strong>{error}</strong>
          </p>
          {errorDetails.length > 0 && (
            <ul className="error-details-list">
              {errorDetails.map((detail, idx) => (
                <li key={idx}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--card-bg)",
          border: "1px solid var(--border-color)",
          borderRadius: "6px",
          padding: "1.5rem",
        }}
      >
        <h2 style={{ marginBottom: "1rem" }}>
          {mode === "login" ? "Sign In" : "Create Account"}
        </h2>

        <div className="form-group" style={{ marginBottom: "1rem" }}>
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
            disabled={submitting}
          />
        </div>

        <div className="form-group" style={{ marginBottom: "1.25rem" }}>
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              mode === "register" ? "At least 8 characters" : "Your password"
            }
            required
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            disabled={submitting}
          />
        </div>

        <button
          type="submit"
          className="primary"
          style={{ width: "100%" }}
          disabled={submitting}
        >
          {submitting
            ? mode === "login"
              ? "Signing in..."
              : "Creating account..."
            : mode === "login"
              ? "Sign In"
              : "Create Account"}
        </button>

        <div style={{ marginTop: "1rem", textAlign: "center" }}>
          <button
            type="button"
            onClick={handleToggleMode}
            disabled={submitting}
          >
            {mode === "login"
              ? "Need an account? Register"
              : "Already have an account? Sign In"}
          </button>
        </div>
      </form>
    </div>
  );
}
