import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Admin from "./pages/Admin.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import Onboarding from "./pages/Onboarding.jsx";
import { api } from "./lib/api.js";
import { supabase } from "./lib/supabaseClient.js";
import { COLORS, FONTS_CSS } from "./styles/theme.js";

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = loading, null = signed out
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    api
      .get("/auth/me")
      .then(setProfile)
      .finally(() => setProfileLoading(false));
  }, [session]);

  if (session === undefined || (session && profileLoading)) {
    return (
      <div style={{ background: COLORS.bg, minHeight: "100vh", color: COLORS.textDim, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <style>{FONTS_CSS}</style>
        Loading…
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <style>{FONTS_CSS}</style>
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      </>
    );
  }

  if (!profile?.onboarded) {
    return (
      <>
        <style>{FONTS_CSS}</style>
        <Routes>
          <Route path="*" element={<Onboarding onComplete={() => window.location.reload()} />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <style>{FONTS_CSS}</style>
      <Routes>
        <Route path="/" element={<Dashboard profile={profile} />} />
        <Route
          path="/admin"
          element={profile.role === "admin" ? <Admin /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
