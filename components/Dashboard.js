'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { fetchKrwSgd } from '@/lib/fx';
import { fmtDayLong } from '@/lib/time';
import Modal from '@/components/Modal';
import Weather from '@/components/Weather';
import VisitList from '@/components/VisitList';
import CategoryTable from '@/components/CategoryTable';
import VisitForm from '@/components/VisitForm';
import SlotForm from '@/components/SlotForm';
import Itinerary from '@/components/Itinerary';
import Users from '@/components/Users';
import Notifications from '@/components/Notifications';

const TABS = [
  { key: 'weather', label: 'Weather', icon: '🌦️' },
  { key: 'visits', label: 'List of Visits', icon: '📋' },
  { key: 'Food', label: 'Food', icon: '🍜' },
  { key: 'Cafe', label: 'Cafe', icon: '☕' },
  { key: 'Shopping', label: 'Shopping', icon: '🛍️' },
  { key: 'itinerary', label: 'Itinerary', icon: '🗓️' },
  { key: 'users', label: 'Users', icon: '👥' },
];

const TABLES = ['profiles', 'visits', 'favourites', 'slots', 'slot_invites', 'activity'];

export default function Dashboard({ session }) {
  const sb = getSupabase();
  const me = session.user.id;

  const [tab, setTab] = useState('visits');
  const [menuOpen, setMenuOpen] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [visits, setVisits] = useState([]);
  const [favs, setFavs] = useState([]);
  const [slots, setSlots] = useState([]);
  const [invites, setInvites] = useState([]);
  const [activity, setActivity] = useState([]);
  const [fx, setFx] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [seenSnapshot, setSeenSnapshot] = useState(null);
  const [modal, setModal] = useState(null); // { type, visit?, slot? }
  const reloadTimer = useRef(null);

  // ───────────── Load everything ─────────────
  const load = useCallback(async () => {
    const [p, v, f, s, i, a] = await Promise.all([
      sb.from('profiles').select('*').order('username'),
      sb.from('visits').select('*').order('id'),
      sb.from('favourites').select('*'),
      sb.from('slots').select('*').order('day').order('start_time'),
      sb.from('slot_invites').select('*'),
      sb.from('activity').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    const failed = [p, v, f, s, i, a].find((r) => r.error);
    if (failed) setToast(`Couldn't load data: ${failed.error.message}`);
    setProfiles(p.data || []);
    setVisits(v.data || []);
    setFavs(f.data || []);
    setSlots(s.data || []);
    setInvites(i.data || []);
    setActivity(a.data || []);
    setLoaded(true);
  }, [sb]);

  // Live updates: any change by anyone reloads the board (batched).
  useEffect(() => {
    load();
    const channel = sb.channel('trip-board');
    TABLES.forEach((table) => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(reloadTimer.current);
        reloadTimer.current = setTimeout(load, 300);
      });
    });
    channel.subscribe();
    return () => {
      clearTimeout(reloadTimer.current);
      sb.removeChannel(channel);
    };
  }, [sb, load]);

  useEffect(() => {
    fetchKrwSgd().then(setFx);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // ───────────── Lookups ─────────────
  const visitById = useMemo(() => Object.fromEntries(visits.map((v) => [v.id, v])), [visits]);
  const nameOf = useCallback((id) => profiles.find((p) => p.id === id)?.username || 'someone', [profiles]);
  const myProfile = profiles.find((p) => p.id === me);

  const slotLabel = (slot) =>
    `${visitById[slot.visit_id]?.name || 'a place'} · ${fmtDayLong(slot.day)} ${slot.start_time}`;

  const mySlots = slots.filter((s) => s.owner_id === me);
  const joinedSlots = invites
    .filter((i) => i.user_id === me && i.status === 'accepted')
    .map((i) => slots.find((s) => s.id === i.slot_id))
    .filter(Boolean);

  const pendingInvites = invites
    .filter((i) => i.user_id === me && i.status === 'pending')
    .map((invite) => {
      const slot = slots.find((s) => s.id === invite.slot_id);
      return slot ? { invite, label: slotLabel(slot), ownerId: slot.owner_id } : null;
    })
    .filter(Boolean);

  const feed = activity.filter((a) => a.actor_id !== me && (!a.target_user || a.target_user === me));
  const unread =
    pendingInvites.length +
    (myProfile ? feed.filter((a) => new Date(a.created_at) > new Date(myProfile.last_seen)).length : 0);

  // ───────────── Actions ─────────────
  async function check(promise, failMsg) {
    const { data, error } = await promise;
    if (error) {
      setToast(`${failMsg}: ${error.message}`);
      return { ok: false };
    }
    return { ok: true, data };
  }

  async function log(action, extra) {
    await sb.from('activity').insert({ actor_id: me, action, ...extra });
  }

  async function addVisit(fields) {
    const r = await check(sb.from('visits').insert({ ...fields, added_by: me }).select().single(), "Couldn't add visit");
    if (!r.ok) return false;
    await log('new_visit', { visit_id: r.data.id, detail: `${r.data.name} (${r.data.category})` });
    setModal(null);
    setToast(`Added ${r.data.name}`);
    load();
    return true;
  }

  async function updateVisit(id, fields) {
    const r = await check(sb.from('visits').update(fields).eq('id', id), "Couldn't save");
    if (!r.ok) return false;
    setModal(null);
    load();
    return true;
  }

  async function removeVisit(v) {
    if (!window.confirm(`Remove "${v.name}" from the list for everyone? Any calendar slots for it are removed too.`)) return;
    const r = await check(sb.from('visits').delete().eq('id', v.id), "Couldn't remove");
    if (!r.ok) return;
    await log('removed_visit', { visit_id: v.id, detail: v.name });
    load();
  }

  async function toggleFav(v) {
    const has = favs.some((f) => f.visit_id === v.id && f.user_id === me);
    const q = has
      ? sb.from('favourites').delete().eq('user_id', me).eq('visit_id', v.id)
      : sb.from('favourites').insert({ user_id: me, visit_id: v.id });
    const r = await check(q, "Couldn't update favourite");
    if (r.ok) load();
  }

  async function addSlot(visit, { day, start_time, duration }) {
    const r = await check(
      sb.from('slots').insert({ owner_id: me, visit_id: visit.id, day, start_time, duration }).select().single(),
      "Couldn't add to itinerary"
    );
    if (!r.ok) return false;
    await log('added_slot', { visit_id: visit.id, slot_id: r.data.id, detail: slotLabel(r.data) });
    setModal(null);
    setToast(`Added ${visit.name} to ${fmtDayLong(day)} at ${start_time}`);
    load();
    return true;
  }

  async function moveSlot(slot, { day, start_time, duration }) {
    const r = await check(sb.from('slots').update({ day, start_time, duration }).eq('id', slot.id), "Couldn't move");
    if (!r.ok) return false;
    await log('moved_slot', {
      visit_id: slot.visit_id,
      slot_id: slot.id,
      detail: `${visitById[slot.visit_id]?.name || 'a place'} to ${fmtDayLong(day)} ${start_time}`,
    });
    setModal(null);
    load();
    return true;
  }

  async function removeSlot(slot) {
    if (!window.confirm(`Delete ${slotLabel(slot)} from your itinerary?`)) return false;
    const r = await check(sb.from('slots').delete().eq('id', slot.id), "Couldn't delete");
    if (!r.ok) return false;
    await log('removed_slot', { visit_id: slot.visit_id, slot_id: slot.id, detail: slotLabel(slot) });
    load();
    return true;
  }

  async function invite(slot, userId) {
    const r = await check(sb.from('slot_invites').insert({ slot_id: slot.id, user_id: userId }), "Couldn't invite");
    if (!r.ok) return;
    await log('invited', { visit_id: slot.visit_id, slot_id: slot.id, target_user: userId, detail: slotLabel(slot) });
    setToast(`Invited ${nameOf(userId)}`);
    load();
  }

  async function answerInvite(inv, status) {
    const r = await check(
      sb.from('slot_invites').update({ status }).eq('slot_id', inv.slot_id).eq('user_id', me),
      "Couldn't answer"
    );
    if (!r.ok) return;
    const slot = slots.find((s) => s.id === inv.slot_id);
    if (slot) {
      await log(status, { visit_id: slot.visit_id, slot_id: slot.id, target_user: slot.owner_id, detail: slotLabel(slot) });
    }
    load();
  }

  async function leaveSlot(slot) {
    if (!window.confirm(`Leave ${slotLabel(slot)}?`)) return false;
    const r = await check(
      sb.from('slot_invites').delete().eq('slot_id', slot.id).eq('user_id', me),
      "Couldn't leave"
    );
    if (r.ok) load();
    return r.ok;
  }

  async function openBell() {
    setSeenSnapshot(myProfile?.last_seen || null);
    setBellOpen(true);
    await sb.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', me);
  }

  async function signOut() {
    await sb.auth.signOut();
  }

  // ───────────── Render ─────────────
  const current = TABS.find((t) => t.key === tab);

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">🇰🇷 Korea Trip</div>
        <nav>
          {TABS.map((t) => (
            <button
              key={t.key}
              className={tab === t.key ? 'active' : ''}
              onClick={() => {
                setTab(t.key);
                setMenuOpen(false);
              }}
            >
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            ☰
          </button>
          <div className="topbar-title">{current?.label}</div>
          <div className="topbar-right">
            <span className="muted small">
              Logged in as <strong>{myProfile?.username || '…'}</strong>
            </span>
            <button className="bell" onClick={() => (bellOpen ? setBellOpen(false) : openBell())} aria-label="Notifications">
              🔔{unread > 0 && <span className="badge">{unread}</span>}
            </button>
            <button className="btn small" onClick={signOut}>
              Log out
            </button>
          </div>
          {bellOpen && (
            <Notifications
              feed={feed}
              lastSeen={seenSnapshot}
              pendingInvites={pendingInvites}
              nameOf={nameOf}
              onAnswer={answerInvite}
              onClose={() => setBellOpen(false)}
            />
          )}
        </header>

        <div className="content">
          {!loaded && tab !== 'weather' ? (
            <div className="panel">Loading…</div>
          ) : (
            <>
              {tab === 'weather' && <Weather />}
              {tab === 'visits' && (
                <VisitList
                  visits={visits}
                  favs={favs}
                  me={me}
                  nameOf={nameOf}
                  onNew={() => setModal({ type: 'newVisit' })}
                  onRemove={removeVisit}
                  onEdit={(v) => setModal({ type: 'editVisit', visit: v })}
                />
              )}
              {['Food', 'Cafe', 'Shopping'].includes(tab) && (
                <CategoryTable
                  category={tab}
                  visits={visits}
                  favs={favs}
                  me={me}
                  fx={fx}
                  onFav={toggleFav}
                  onAddToItinerary={(v) => setModal({ type: 'addSlot', visit: v })}
                  onEdit={(v) => setModal({ type: 'editVisit', visit: v })}
                  onNew={() => setModal({ type: 'newVisit', category: tab })}
                />
              )}
              {tab === 'itinerary' && (
                <Itinerary
                  me={me}
                  mySlots={mySlots}
                  joinedSlots={joinedSlots}
                  invites={invites}
                  profiles={profiles}
                  visitById={visitById}
                  nameOf={nameOf}
                  onRemove={removeSlot}
                  onMove={(slot) => setModal({ type: 'moveSlot', slot, visit: visitById[slot.visit_id] })}
                  onInvite={invite}
                  onLeave={leaveSlot}
                />
              )}
              {tab === 'users' && (
                <Users profiles={profiles} favs={favs} visitById={visitById} me={me} slots={slots} />
              )}
            </>
          )}
        </div>
      </main>

      {modal?.type === 'newVisit' && (
        <Modal title="New visit" onClose={() => setModal(null)}>
          <VisitForm
            mode="new"
            initial={{ category: modal.category || 'Food' }}
            onSave={addVisit}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.type === 'editVisit' && (
        <Modal title={`Edit ${modal.visit.name}`} onClose={() => setModal(null)}>
          <VisitForm
            mode="edit"
            initial={modal.visit}
            onSave={(fields) => updateVisit(modal.visit.id, fields)}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.type === 'addSlot' && (
        <Modal title="Add to my itinerary" onClose={() => setModal(null)}>
          <SlotForm
            visit={modal.visit}
            submitLabel="Add to itinerary"
            onSave={(f) => addSlot(modal.visit, f)}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.type === 'moveSlot' && (
        <Modal title="Move slot" onClose={() => setModal(null)}>
          <SlotForm
            visit={modal.visit}
            initial={modal.slot}
            submitLabel="Move"
            onSave={(f) => moveSlot(modal.slot, f)}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
