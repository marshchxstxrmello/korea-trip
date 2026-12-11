import { createClient } from '@supabase/supabase-js';

let client = null;

// Created on first use (in the browser), so the build never needs the keys.
export function getSupabase() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error(
        'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. See README step 3.'
      );
    }
    client = createClient(url, key);
  }
  return client;
}

// Friends log in with a username. Supabase needs an email behind the scenes,
// so each username becomes a made-up address that never receives mail.
export const EMAIL_DOMAIN = 'korea-trip.example.com';

export function usernameToEmail(username) {
  return `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`;
}

export const USERNAME_RULE = /^[a-z0-9_]{3,20}$/;
