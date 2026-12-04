import React, { useState } from "react";

let csrfToken = "";

const postSession = async (mode, credentials) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    const headers = { "Content-Type": "application/json" };
    if (csrfToken) headers["x-csrf-token"] = csrfToken;
    const response = await fetch("/apisite/kandi/session/" + mode, {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify(credentials),
    });

    const nextToken = response.headers.get("x-csrf-token");
    if (nextToken) csrfToken = nextToken;
    if (response.status === 403 && nextToken && attempt === 0) continue;

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.detail || data.errors?.[0]?.message || "Unable to " + mode + ".");
    }
    return data;
  }
  throw new Error("Could not complete the request because CSRF validation failed.");
};

const Login = ({ initialMode = "login" }) => {
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setCode("");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextMode === "login" ? "/login" : "/signup");
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setError("Enter your username and password.");
      return;
    }

    if (mode === "signup") {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(cleanUsername)) {
        setError("Username must be 3–20 characters using letters, numbers or underscores.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
    }

    setBusy(true);
    try {
      await postSession(mode, {
        username: cleanUsername,
        password,
        code: mode === "login" ? code.trim() || null : null,
      });

      const sessionResponse = await fetch("/apisite/kandi/session/me", {
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const session = await sessionResponse.json().catch(() => ({}));
      if (!sessionResponse.ok || !session.user?.username) {
        throw new Error("Your account was accepted, but the session could not be verified.");
      }
      window.location.assign("/home");
    } catch (requestError) {
      setError(requestError.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <main className="kandi-auth-stage">
        <div className="kandi-auth-brand">
          <img src="/assets/logo.png" alt="Project Kandi" />
        </div>

        <section className="kandi-auth-card" aria-labelledby="kandi-auth-title">
          <h1 id="kandi-auth-title">{mode === "login" ? "LOG IN" : "SIGN UP NOW"}</h1>

          {error && <div className="kandi-auth-alert" role="alert">{error}</div>}

          <div className="kandi-auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>Log In</button>
            <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => changeMode("signup")}>Sign Up</button>
          </div>

          <form onSubmit={submit} noValidate>
            <input
              type="text"
              name="username"
              placeholder="Username"
              autoComplete="username"
              maxLength={20}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={busy}
              required
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              maxLength={64}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              required
            />
            {mode === "login" && (
              <input
                type="text"
                name="code"
                placeholder="2FA code (if enabled)"
                autoComplete="one-time-code"
                inputMode="numeric"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                disabled={busy}
              />
            )}
            <button className="kandi-auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}
            </button>
            <p className="kandi-auth-legal">
              By continuing, you agree to our <a href="/auth/tos">Terms</a> and <a href="/auth/privacy">Privacy Policy</a>.
            </p>
            <p className="kandi-auth-switch">
              {mode === "login" ? "Don't have an account? " : "Already have an account? "}
              <a href={mode === "login" ? "/signup" : "/login"} onClick={(event) => { event.preventDefault(); changeMode(mode === "login" ? "signup" : "login"); }}>
                {mode === "login" ? "Sign Up" : "Log In"}
              </a>
            </p>
          </form>
        </section>
      </main>

      <style jsx global>{`
        html, body, body > div:first-child, #__next {
          min-height: 100%;
          margin: 0;
        }
        body {
          background: #e0509c url("/assets/pattern.png") repeat;
          color: #1d1d1f;
          font-family: Nunito, "Segoe UI", Arial, sans-serif;
        }
        .kandi-auth-stage {
          position: relative;
          box-sizing: border-box;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 26px;
          padding: 28px 18px;
          background: radial-gradient(ellipse at 28% 50%, rgba(255,255,255,.18), rgba(255,255,255,0) 62%), #e0509c url("/assets/pattern.png") repeat;
        }
        .kandi-auth-brand { width: 100%; display: flex; justify-content: center; }
        .kandi-auth-brand img {
          display: block;
          width: min(86vw, 420px);
          max-height: 180px;
          object-fit: contain;
          filter: drop-shadow(0 6px 14px rgba(90,10,60,.35));
        }
        .kandi-auth-card {
          box-sizing: border-box;
          width: 100%;
          max-width: 480px;
          padding: 28px 22px 24px;
          border-radius: 8px;
          background: #fff8fb;
          color: #1d1d1f;
          box-shadow: 0 14px 44px rgba(90,10,60,.38);
        }
        .kandi-auth-card h1 {
          margin: 0 0 18px;
          color: #8e225e;
          text-align: center;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: .6px;
        }
        .kandi-auth-card form { display: flex; flex-direction: column; gap: 12px; }
        .kandi-auth-card input {
          box-sizing: border-box;
          width: 100%;
          height: 50px;
          border: 1px solid #e5d3dc;
          border-radius: 6px;
          background: #fff;
          color: #1d1d1f;
          padding: 0 16px;
          font: inherit;
          font-size: 17px;
        }
        .kandi-auth-card input::placeholder { color: #7d6f77; }
        .kandi-auth-card input:focus { outline: 2px solid #ff6bb5; border-color: #ff6bb5; }
        .kandi-auth-tabs { display: flex; gap: 8px; margin: 0 0 16px; }
        .kandi-auth-tabs button {
          flex: 1;
          border: 1px solid #e5d3dc;
          border-radius: 6px;
          background: #fff;
          color: #8e225e;
          padding: 10px;
          font: inherit;
          font-weight: 800;
          cursor: pointer;
        }
        .kandi-auth-tabs button.active { border-color: #b8307e; background: #b8307e; color: #fff; }
        .kandi-auth-submit {
          height: 52px;
          border: 0;
          border-radius: 6px;
          background: #b8307e;
          color: #fff;
          font: 800 18px Nunito, Arial, sans-serif;
          cursor: pointer;
        }
        .kandi-auth-submit:hover { background: #9d2569; }
        .kandi-auth-submit:disabled { opacity: .65; cursor: wait; }
        .kandi-auth-alert {
          margin: 0 0 12px;
          padding: 10px 12px;
          border: 1px solid #f3a6b1;
          border-radius: 6px;
          background: #ffe9ec;
          color: #a1213a;
          font-size: 15px;
        }
        .kandi-auth-legal, .kandi-auth-switch {
          margin: 2px 0 0;
          color: #7d6f77;
          text-align: center;
          font-size: 14px;
        }
        .kandi-auth-switch { font-size: 15px; }
        .kandi-auth-card a { color: #d6338a; font-weight: 700; text-decoration: none; }
        .kandi-auth-card a:hover { text-decoration: underline; }
        @media (min-width: 900px) {
          .kandi-auth-stage {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(400px, 520px);
            gap: clamp(30px, 6vw, 100px);
            padding: clamp(30px, 5vw, 80px);
            justify-content: center;
            align-content: center;
            max-width: 1500px;
            margin: 0 auto;
          }
          .kandi-auth-brand { justify-self: center; }
          .kandi-auth-brand img { width: min(100%, 640px); }
          .kandi-auth-card { max-width: none; padding: 38px 40px 32px; }
          .kandi-auth-card h1 { font-size: 29px; margin-bottom: 22px; }
        }
      `}</style>
    </>
  );
};

export default Login;
