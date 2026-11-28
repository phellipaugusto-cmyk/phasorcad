import { AxButton, AxSegmented, AxSelect } from "../../ui/fields";
import type { CircuitElement } from "../../core/CircuitElement";

export interface SwitchControlChange {
  /* "" = manual (sem bobina). */
  controlledBy?: string;
  normallyClosed?: boolean;
  momentary?: boolean;
}

interface SwitchFieldsProps {
  /* Como está no editor (o que o usuário configurou). */
  element: CircuitElement;
  /* Como ficou depois das bobinas (estado real). */
  resolved: CircuitElement;
  contactors: CircuitElement[];
  onToggle: () => void;
  onPulse: () => void;
  onControlChange: (change: SwitchControlChange) => void;
}

/* Interruptor manual ou contato comandado por uma bobina. */
export function SwitchFields({
  element,
  resolved,
  contactors,
  onToggle,
  onPulse,
  onControlChange,
}: SwitchFieldsProps) {
  const controller = contactors.find(
    (item) => item.id === element.controlledBy
  );
  const closed = resolved.closed !== false;

  return (
    <div className="motor-fields">
      <div>
        <strong>Estado:</strong>{" "}
        <span style={{ color: closed ? "#15803d" : "#b91c1c" }}>
          {closed ? "fechado (ligado)" : "aberto (desligado)"}
        </span>
      </div>

      <AxSelect
        label="Acionamento"
        value={controller ? controller.id : "manual"}
        options={[
          { value: "manual", label: "Manual" },
          ...contactors.map((item) => ({ value: item.id, label: `Contato de ${item.label}` })),
        ]}
        onChange={(value) => onControlChange({ controlledBy: value === "manual" ? "" : value })}
      />

      {controller ? (
        <>
          <AxSegmented
            label="Tipo de contato"
            value={element.normallyClosed ? "NF" : "NA"}
            options={[
              { value: "NA", label: "NA (fecha)" },
              { value: "NF", label: "NF (abre)" },
            ]}
            onChange={(value) => onControlChange({ normallyClosed: value === "NF" })}
          />
          <p className="motor-summary">
            Estado automático: segue a bobina {controller.label}. Para
            mudar, ligue ou desligue o que alimenta a bobina.
          </p>
        </>
      ) : (
        <>
          <AxSelect
            label="Tipo"
            value={
              element.momentary
                ? element.normallyClosed
                  ? "pulso-NF"
                  : "pulso-NA"
                : "retem"
            }
            options={[
              { value: "retem", label: "Interruptor (retém)" },
              { value: "pulso-NA", label: "Botoeira NA (liga)" },
              { value: "pulso-NF", label: "Botoeira NF (desliga)" },
            ]}
            onChange={(value) =>
              onControlChange({
                momentary: value !== "retem",
                normallyClosed: value === "pulso-NF",
              })
            }
          />
          {element.momentary ? (
            <>
              <AxButton label="Pressionar" variant="primary" onClick={onPulse} />
              <p className="motor-summary">
                Botoeira: fica pressionada por um instante e volta
                sozinha. No desenho, duplo clique também pressiona.
              </p>
            </>
          ) : (
            <AxButton
              label={closed ? "Desligar" : "Ligar"}
              variant={closed ? "secondary" : "primary"}
              onClick={onToggle}
            />
          )}
        </>
      )}
    </div>
  );
}
