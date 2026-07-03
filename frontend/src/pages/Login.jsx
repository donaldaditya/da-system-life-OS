import { useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { COLORS, button, card, h1, input, kicker, page } from "../styles/theme.js";

export default function Login() {
  const [mode, setMode] = useState("signin"); // 'signin' | 'signup'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName || email.split("@")[0] } },
        });
        if (signUpError) throw signUpError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ...page, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...card, width: 380, padding: "28px 26px" }}>
        <div style={kicker}>DA-SYSTEM · LIFE OS</div>
        <h1 style={{ ...h1, marginBottom: 20 }}>{mode === "signin" ? "Sign in" : "Create account"}</h1>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "signup" && (
            <input
              style={input}
              placeholder="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          )}
          <input
            style={input}
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            style={input}
            type="password"
            placeholder="Password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <div style={{ color: COLORS.red, fontSize: 12.5 }}>{error}</div>}

          <button type="submit" disabled={loading} style={{ ...button, marginTop: 4, opacity: loading ? 0.6 : 1 }}>
            {loading ? "Working…" : mode === "signin" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <div style={{ marginTop: 16, fontSize: 12.5, color: COLORS.textDim, textAlign: "center" }}>
          {mode === "signin" ? (
            <>
              No account?{" "}
              <a href="#" onClick={(e) => { e.preventDefault(); setMode("signup"); }} style={{ color: COLORS.orange }}>
                Sign up
              </a>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <a href="#" onClick={(e) => { e.preventDefault(); setMode("signin"); }} style={{ color: COLORS.orange }}>
                Sign in
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
