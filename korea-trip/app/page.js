'use client';

import { useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import Login from '@/components/Login';
import Dashboard from '@/components/Dashboard';

export default function Page() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [configError, setConfigError] = useState(null);

  useEffect(() => {
    let sb;
    try {
      sb = getSupabase();
    } catch (e) {
      setConfigError(e.message);
      return undefined;
    }
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (configError) {
    return (
      <div className="center-box">
        <h2>Setup needed</h2>
        <p>{configError}</p>
      </div>
    );
  }
  if (session === undefined) return <div className="center-box">Loading…</div>;
  if (!session) return <Login />;
  return <Dashboard session={session} />;
}
