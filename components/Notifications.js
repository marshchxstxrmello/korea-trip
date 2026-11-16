'use client';

function timeLabel(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export function describeActivity(a, nameOf) {
  const who = nameOf(a.actor_id);
  const what = a.detail || '';
  switch (a.action) {
    case 'new_visit':
      return `${who} added a new place: ${what}`;
    case 'removed_visit':
      return `${who} removed the place ${what}`;
    case 'added_slot':
      return `${who} added ${what} to their itinerary`;
    case 'removed_slot':
      return `${who} removed ${what} from their itinerary`;
    case 'moved_slot':
      return `${who} moved ${what}`;
    case 'invited':
      return `${who} invited you to ${what}`;
    case 'accepted':
      return `${who} accepted your invite to ${what}`;
    case 'declined':
      return `${who} declined your invite to ${what}`;
    default:
      return `${who}: ${a.action} ${what}`;
  }
}

export default function Notifications({ feed, lastSeen, pendingInvites, nameOf, onAnswer, onClose }) {
  return (
    <div className="bell-panel">
      <div className="modal-head">
        <h3>Notifications</h3>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      {pendingInvites.length > 0 && (
        <div className="invites">
          {pendingInvites.map(({ invite, label, ownerId }) => (
            <div key={invite.slot_id} className="invite">
              <div>
                <strong>{nameOf(ownerId)}</strong> invited you to {label}
              </div>
              <div>
                <button className="btn small primary" onClick={() => onAnswer(invite, 'accepted')}>
                  Accept
                </button>{' '}
                <button className="btn small" onClick={() => onAnswer(invite, 'declined')}>
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {feed.length === 0 ? (
        <p className="muted">Nothing yet.</p>
      ) : (
        <ul className="feed">
          {feed.map((a) => (
            <li key={a.id} className={lastSeen && new Date(a.created_at) > new Date(lastSeen) ? 'unread' : ''}>
              <span className="muted small">{timeLabel(a.created_at)}</span> {describeActivity(a, nameOf)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
