import { ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import { useState } from "react";

export type AuthUser = { name: string; email: string };

const DEMO_EMAIL = "demo@gostudio.ai";
const DEMO_PASSWORD = "CanvasDemo2026!";

export function AuthScreen({ onAuthenticated }: { onAuthenticated: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const savedAccount = JSON.parse(localStorage.getItem("canvas-local-account") || "null") as { name: string; email: string; password: string } | null;
    if (mode === "login" && email !== DEMO_EMAIL && (!savedAccount || email !== savedAccount.email || password !== savedAccount.password)) {
      setError("The email or password is incorrect.");
      return;
    }
    if (mode === "login" && email === DEMO_EMAIL && password !== DEMO_PASSWORD && (!savedAccount || email !== savedAccount.email || password !== savedAccount.password)) {
      setError("The email or password is incorrect.");
      return;
    }
    if (mode === "signup" && (!name.trim() || password.length < 6)) {
      setError("Enter your name and a password with at least 6 characters.");
      return;
    }
    if (mode === "signup") localStorage.setItem("canvas-local-account", JSON.stringify({ name: name.trim(), email, password }));
    const user = mode === "login" ? { name: email === DEMO_EMAIL ? "Demo creator" : (savedAccount?.name || "Canvas creator"), email } : { name: name.trim(), email };
    localStorage.setItem("canvas-auth-user", JSON.stringify(user));
    onAuthenticated(user);
  };

  return <main className="auth-screen">
    <div className="auth-art"><div className="auth-art-orb orb-one" /><div className="auth-art-orb orb-two" /><div className="auth-art-copy"><span>CANVAS / 01</span><h1>Ideas become<br /><em>visuals.</em></h1><p>A focused creative studio for turning direction into images people remember.</p></div><div className="auth-art-footer"><span>AI creative workspace</span><span>fal powered</span></div></div>
    <section className="auth-card">
      <div className="auth-brand"><div className="brand-mark"><Sparkles size={16} /></div><strong>canvas</strong><span>AI studio</span></div>
      <div className="auth-heading"><p className="eyebrow">Welcome back</p><h2>{mode === "login" ? "Enter your studio." : "Create your studio."}</h2><p>{mode === "login" ? "Sign in to continue making something remarkable." : "Start a local demo workspace in seconds."}</p></div>
      <div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Log in</button><button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); }}>Sign up</button></div>
      <form onSubmit={submit} className="auth-form">
        {mode === "signup" && <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        <label>Password<div className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></label>
        {error && <div className="auth-error">{error}</div>}
        <button className="auth-submit">{mode === "login" ? "Enter Canvas" : "Create account"} <ArrowRight size={16} /></button>
      </form>
      <small className="auth-note">This assignment build uses local authentication. Production account security and cloud sessions are planned for Version 2.</small>
    </section>
  </main>;
}
