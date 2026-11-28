import { AxOptionalNumberField } from "../../ui/fields";
import type {
  CircuitElement,
  MeasuredReadings,
} from "../../core/CircuitElement";

interface MeasuredFieldsProps {
  element: CircuitElement;
  /* NaN apaga a leitura. */
  onChange: (quantity: keyof MeasuredReadings, value: number) => void;
}

const FIELDS: { key: keyof MeasuredReadings; label: string }[] = [
  { key: "voltage", label: "Tensão medida (V)" },
  { key: "current", label: "Corrente medida (A)" },
  { key: "power", label: "Potência medida (W)" },
];

/* Leituras da bancada, para o painel "Medido × Simulado". */
export function MeasuredFields({ element, onChange }: MeasuredFieldsProps) {
  const hasReadings = element.measured !== undefined;

  return (
    <details className="motor-fields" open={hasReadings}>
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        Leituras da bancada
      </summary>
      {FIELDS.map((field) => (
        <AxOptionalNumberField
          key={`${element.id}-${field.key}`}
          label={field.label}
          value={element.measured?.[field.key]}
          onCommit={(value) => onChange(field.key, value)}
        />
      ))}
    </details>
  );
}
