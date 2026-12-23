"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [identity, setIdentity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function requestedNext() {
    const value = new URLSearchParams(window.location.search).get("next");
    return value && value.startsWith("/") && !value.startsWith("//") ? value : "/feed";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "login") {
        const normalized = identity.trim().toLowerCase();
        const loginEmail = normalized.includes("@") ? normalized : normalized + "@guhsip.app";
        const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (error) throw error;
        const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
        router.replace(admin ? "/admin" : requestedNext());
        router.refresh();
        return;
      }

      const username = identity.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        setMessage("Username must be 3 to 20 letters, numbers or underscores.");
        return;
      }
      if (!accepted) {
        setMessage("Confirm that you are 18 or older and accept the community rules.");
        return;
      }

      const { data: available, error: checkError } = await supabase.rpc("username_free", { u: username });
      if (checkError) throw checkError;
      if (!available) {
        setMessage("That username is taken or reserved.");
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { username },
          emailRedirectTo: new URL("/auth/callback?next=%2Fonboarding", window.location.origin).toString(),
        },
      });
      if (error) throw error;

      if (data.session) {
        router.replace("/onboarding");
        router.refresh();
      } else {
        setMessage("Almost done. Check your email and verify your account before logging in.");
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      if (!navigator.onLine || /failed to fetch|network|load failed/i.test(raw)) {
        setMessage("You're offline. Check your connection and try again.");
      } else if (/already|registered/i.test(raw)) {
        setMessage("That email already has an account. Try logging in.");
      } else if (/rate|too many/i.test(raw)) {
        setMessage("Too many attempts. Wait a few minutes and try again.");
      } else {
        setMessage(raw || "Something went wrong. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    setMessage("");
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL("/auth/callback?next=" + encodeURIComponent(requestedNext()), window.location.origin).toString() },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google sign-in could not start.");
      setBusy(false);
    }
  }

  return (
    <main className="shell" style={{ maxWidth: 520, paddingTop: 72, paddingBottom: 80 }}>
      <Link className="brand" href="/">GUHSI<span>P</span></Link>
      <section className="preview" style={{ marginTop: 28, transform: "none" }}>
        <p className="eyebrow">YOUR PEOPLE. YOUR STORIES. YOUR SPACE.</p>
        <h1 style={{ fontSize: 48, marginTop: 12 }}>{mode === "login" ? "Welcome back." : "Join the circle."}</h1>
        <div style={{ display: "flex", gap: 10, marginBottom: 22 }}>
          <button className="pill" type="button" onClick={() => { setMode("login"); setMessage(""); }}>Log in</button>
          <button className="pill" type="button" onClick={() => { setMode("signup"); setMessage(""); }}>Sign up</button>
        </div>
        <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
          <label>
            <span>{mode === "login" ? "Email or username" : "Choose a username"}</span>
            <input required value={identity} onChange={(event) => setIdentity(event.target.value)} autoComplete={mode === "login" ? "username" : "nickname"} style={fieldStyle} />
          </label>
          {mode === "signup" && (
            <label>
              <span>Email address</span>
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" style={fieldStyle} />
            </label>
          )}
          <label>
            <span>Password</span>
            <input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} style={fieldStyle} />
          </label>
          {mode === "signup" && (
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", color: "var(--muted)", fontSize: 13 }}>
              <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
              I am 18 or older and agree to follow the GUHSIP community rules.
            </label>
          )}
          <button className="pill" disabled={busy} type="submit">{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
        </form>
        <p className="g-login-forgot"><Link href="/forgot-password">Forgot your password? Reset it</Link></p>
        <div style={{ textAlign: "center", color: "var(--muted)", padding: "16px 0" }}>or</div>
        <button className="pill" disabled={busy} type="button" onClick={googleSignIn}>Continue with Google</button>
        <p role="status" aria-live="polite" style={{ color: message ? "#ff9b9b" : "var(--muted)", minHeight: 24, fontSize: 13 }}>{message}</p>
        <p style={{ color: "var(--muted)", fontSize: 12 }}>This is the first migrated authentication screen. You can reset your password by email or with your saved recovery code.</p>
      </section>
    </main>
  );
}

const fieldStyle: CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 7,
  padding: "13px 14px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  background: "#090e27",
  color: "var(--ink)",
};
