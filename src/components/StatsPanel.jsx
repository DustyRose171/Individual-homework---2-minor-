import { REGIONS } from '../constants.js';

export default function StatsPanel({ places, total }) {
  const counts = {};
  for (const place of places) {
    counts[place.region] = (counts[place.region] ?? 0) + 1;
  }

  return (
    <section className="stats">
      <h2>Статистика</h2>
      <p className="stats-total">
        Показано <strong>{places.length}</strong> из {total}
      </p>
      <ul className="list-group list-group-flush stats-regions">
        {REGIONS.map((region) => (
          <li key={region.id} className="list-group-item">
            <span>{region.label}</span>
            <span className="stats-count">{counts[region.id] ?? 0}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
