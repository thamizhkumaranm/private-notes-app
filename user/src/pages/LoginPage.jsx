import { useState } from "react";

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      onLogin(data.user, data.token);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell min-vh-100 d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-sm-10 col-md-7 col-lg-5">
            <section className="card auth-card border-0 shadow-sm">
              <div className="card-body p-4 p-md-5">
                <p className="text-primary fw-semibold small text-uppercase mb-2">
                  Private Notes
                </p>
                <h1 className="h2 fw-bold mb-2">Welcome back</h1>
                <p className="text-body-secondary mb-4">
                  Sign in to open your private workspace.
                </p>

                <form className="d-grid gap-3" onSubmit={handleSubmit}>
                  <div>
                    <label className="form-label fw-semibold" htmlFor="email">
                      Email
                    </label>
                    <input
                      className="form-control form-control-lg"
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label fw-semibold" htmlFor="password">
                      Password
                    </label>
                    <input
                      className="form-control form-control-lg"
                      id="password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>

                  <button
                    className="btn btn-primary btn-lg w-100"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : "Sign in"}
                  </button>

                  {error && (
                    <p className="alert alert-danger mb-0" role="alert">
                      {error}
                    </p>
                  )}
                </form>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default LoginPage;
