'use client';

export default function Users({ profiles, favs, visitById, me, slots }) {
  return (
    <div className="panel">
      <h2>Users</h2>
      <p className="muted">Everyone on the trip and the places they've starred.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Favourited visits</th>
              <th>Slots</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => {
              const mine = favs.filter((f) => f.user_id === p.id).map((f) => visitById[f.visit_id]).filter(Boolean);
              return (
                <tr key={p.id}>
                  <td>
                    {p.username}
                    {p.id === me && <span className="muted"> (you)</span>}
                  </td>
                  <td>
                    {mine.length === 0 ? (
                      <span className="muted">☆ none yet</span>
                    ) : (
                      mine.map((v) => (
                        <span key={v.id} className="fav-chip">
                          ★ {v.name}
                        </span>
                      ))
                    )}
                  </td>
                  <td>{slots.filter((s) => s.owner_id === p.id).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
