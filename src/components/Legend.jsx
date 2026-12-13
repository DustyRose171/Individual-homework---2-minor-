import { TYPES } from '../constants.js';

export default function Legend() {
  return (
    <section className="legend">
      <h2>Легенда</h2>
      <ul className="list-group list-group-flush legend-list">
        {TYPES.filter((type) => type.color).map((type) => (
          <li key={type.id} className="list-group-item">
            <span className="legend-mark" aria-hidden="true">
              <span className="dot" style={{ color: type.color }} />
            </span>
            {type.label}
          </li>
        ))}
        <li className="list-group-item legend-favorite">
          <span className="legend-mark" aria-hidden="true">
            <span className="favorite-sample">
              <span className="dot" />
            </span>
          </span>
          Избранное
        </li>
      </ul>
    </section>
  );
}
