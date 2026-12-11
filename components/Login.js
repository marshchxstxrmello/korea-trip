'use client';

import { useState } from 'react';
import { getSupabase, usernameToEmail, USERNAME_RULE } from '@/lib/supabase';

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (!USERNAME_RULE.test(u)) {
      setMessage('Username: 3–20 characters using lowercase letters, numbers or _');
      return;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setMessage('');
    const sb = getSupabase();
    const email = usernameToEmail(u);
    let error = null;

    if (mode === 'signup') {
      const res = await sb.auth.signUp({ email, password, options: { data: { username: u } } });
      error = res.error;
      if (!error && !res.data.session) {
        const signIn = await sb.auth.signInWithPassword({ email, password });
        error = signIn.error;
      }
    } else {
      const res = await sb.auth.signInWithPassword({ email, password });
      error = res.error;
    }

    setBusy(false);
    if (error) {
      const text = error.message || 'Something went wrong';
      if (/not confirmed/i.test(text)) {
        setMessage('Account created, but "Confirm email" is still on in Supabase. Turn it off (README step 2), then log in.');
      } else if (/already registered/i.test(text)) {
        setMessage('That username is taken. Pick another, or log in instead.');
      } else if (/invalid login credentials/i.test(text)) {
        setMessage('Wrong username or password.');
      } else {
        setMessage(text);
      }
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="brand login-brand">
          <span className="logo">K</span>
          <span className="brand-text">Korea Trip</span>
        </div>
        <p className="muted">21-Dec-26 → 11-Jan-27 · Yonsei, Seoul</p>

        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          />
        </label>

        {message && <p className="error">{message}</p>}

        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}
        </button>

        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setMessage('');
          }}
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>
      </form>
    </div>
  );
}
