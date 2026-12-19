import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/authContext";
import apiClient from "../api/apiClient";

export default function Login() {
  const { login } = useContext(AuthContext);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { data } = await apiClient.post("/auth/login", { identifier, password });
      if (!data?.token) {
        throw new Error("The server did not return an authentication token.");
      }
      login(data.token);
    } catch (error) {
      const response = error.response?.data;
      setErrorMessage(
        response?.errors?.join(" ")
        || response?.message
        || response?.error
        || error.message
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-labelledby="login-title">
        <p className="app-kicker">TASKLINE WORKSPACE</p>
        <h1 id="login-title">Sign in</h1>
        <p className="auth-intro">Sign in with your username or email to manage your tasks.</p>
        {errorMessage && <p className="form-message" role="alert">{errorMessage}</p>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-identifier">Username or email</label>
          <input
            autoComplete="username"
            id="login-identifier"
            onChange={(event) => setIdentifier(event.target.value)}
            required
            value={identifier}
          />
          <label htmlFor="login-password">Password</label>
          <input
            autoComplete="current-password"
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <button className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          Need an account? <Link to="/signup">Create one</Link>
        </p>
      </section>
    </main>
  );
}