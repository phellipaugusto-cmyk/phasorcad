/*
 * Botões lado a lado para escolhas curtas (Y/Δ, ABC/ACB, NA/NF):
 * as opções ficam todas à vista e um toque escolhe.
 */
export interface SegmentedOption {
  value: string;
  label: string;
}

export function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: SegmentedOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="seg-field">
      <span className="seg-label">{label}</span>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`seg-item${selected ? " seg-selected" : ""}`}
              onClick={() => {
                if (!selected) onChange(option.value);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
