import { TYPES } from '../constants.js';

export default function Filters({ value, onChange }) {
  return (
    <div className="filters d-flex flex-wrap gap-2" role="group" aria-label="Фильтр по типу памятника">
      {TYPES.map((type) => {
        const active = value === type.id;
        return (
          <button
            key={type.id}
            type="button"
            className={`btn btn-sm btn-outline-secondary${active ? ' active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(type.id)}
          >
            {type.label}
          </button>
        );
      })}
    </div>
  );
}
