import {
  Button,
  NumberInput,
  SegmentedControl,
  SegmentedControlItem,
  Selector,
  Slider,
} from "@astryxdesign/core";

/*
 * Campos do painel de propriedades (piloto Astryx). Mesmo
 * comportamento dos campos antigos: o número só é aplicado ao sair
 * do campo ou com Enter (o NumberInput do Astryx já faz assim).
 */

export function AxNumberField({
  label,
  value,
  onCommit,
  step,
  units,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  step?: number;
  units?: string;
}) {
  return (
    <NumberInput
      label={label}
      size="sm"
      value={Number(value.toPrecision(5))}
      step={step ?? null}
      units={units ?? null}
      onChange={(next) => {
        if (Number.isFinite(next)) {
          onCommit(next);
        }
      }}
    />
  );
}

/* Campo opcional: vazio (×) = sem valor (NaN para o editor). */
export function AxOptionalNumberField({
  label,
  value,
  onCommit,
  units,
}: {
  label: string;
  value: number | undefined;
  onCommit: (value: number) => void;
  units?: string;
}) {
  return (
    <NumberInput
      label={label}
      size="sm"
      value={value ?? null}
      units={units ?? null}
      hasClear
      placeholder="—"
      onChange={(next: number | null) => onCommit(next === null ? Number.NaN : next)}
    />
  );
}

export interface AxOption {
  value: string;
  label: string;
}

export function AxSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: AxOption[];
  onChange: (value: string) => void;
}) {
  return (
    <Selector
      label={label}
      size="sm"
      value={value}
      options={options}
      presentation="adaptive"
      onChange={(next: string) => onChange(next)}
    />
  );
}

export function AxSegmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: AxOption[];
  onChange: (value: string) => void;
}) {
  return (
    <SegmentedControl label={label} size="sm" layout="fill" value={value} onChange={onChange}>
      {options.map((option) => (
        <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
      ))}
    </SegmentedControl>
  );
}

export function AxSlider({
  label,
  value,
  min,
  max,
  step,
  formatValue,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue?: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <Slider
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      valueDisplay="text"
      formatValue={formatValue}
      onChange={(next: number) => onChange(next)}
    />
  );
}

export function AxButton({
  label,
  onClick,
  variant = "secondary",
}: {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "ghost" | "destructive";
}) {
  return <Button label={label} size="sm" variant={variant} onClick={() => onClick()} />;
}
