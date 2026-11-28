import {
  useState,
} from "react";

import type {
  CircuitElement,
  CircuitElementType,
} from "../../core/CircuitElement";

import type {
  MnaElectricalResults,
} from "../../core/MnaElectricalResults";

import { AnimateToggle } from "../Canvas/AnimateToggle";
import { useAnimationClock } from "../Canvas/animationClock";

import {
  buildPhasorEntries,
  type PhasorEntry,
  type PhasorQuantity,
} from "./phasorDiagramData";

import type { ThreePhaseRole } from "../../core/CircuitElement";
import {
  phaseCurrentSymbol,
  phaseVoltageSymbol,
  type Symbol as SymbolName,
} from "../../core/threePhaseNotation";

const markerId = (color: string) => color.replace("#", "");

interface PhasorDiagramProps {
  results: MnaElectricalResults;

  elements: CircuitElement[];

  selectedElementId: string | null;
}

const SIZE = 320;

const CENTER = SIZE / 2;

const RADIUS = 120;

const COLORS: Record<
  CircuitElementType,
  string
> = {
  source: "#15803d",
  currentSource: "#0d9488",
  resistor: "#2563eb",
  capacitor: "#ea580c",
  inductor: "#9333ea",
  motor: "#b45309",
  lamp: "#ca8a04",
  switch: "#475569",
  contactor: "#7c3aed",
  impedance: "#0f766e",
};

const UNITS: Record<
  PhasorQuantity,
  string
> = {
  voltage: "V",
  current: "A",
};

/* Arredonda o fundo de escala para um valor "redondo" logo acima do máximo. */
const NICE_STEPS = [
  1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10,
];

function getNiceScale(
  maximum: number
): number {
  if (maximum <= 0) {
    return 1;
  }

  const exponent = Math.floor(
    Math.log10(maximum)
  );

  const base = 10 ** exponent;

  const fraction = maximum / base;

  const nice =
    NICE_STEPS.find(
      (step) => step >= fraction - 1e-9
    ) ?? 10;

  return nice * base;
}

function formatNumber(
  value: number
): string {
  return Number(
    value.toPrecision(3)
  ).toString();
}

/* Cores por fase (blocos trifásicos): A, B, C. */
const PHASE_COLORS: Record<ThreePhaseRole, string> = {
  A: "#c2410c",
  B: "#1d4ed8",
  C: "#15803d",
};

const LABEL_FONT = 13;

interface EntryStyle {
  color: string;
  dashed: boolean;
  width: number;
}

function findElement(entry: PhasorEntry, elements: CircuitElement[]) {
  return elements.find((element) => element.id === entry.elementId);
}

function isSourceEntry(entry: PhasorEntry): boolean {
  return entry.type === "source" || entry.type === "currentSource";
}

/*
 * Trifásico: cor da fase; gerador em traço cheio, carga tracejada.
 * Demais elementos: cor do tipo, traço cheio.
 */
function entryStyle(entry: PhasorEntry, elements: CircuitElement[]): EntryStyle {
  const group = findElement(entry, elements)?.group;
  if (group) {
    return {
      color: PHASE_COLORS[group.role],
      dashed: group.kind === "load",
      width: group.kind === "load" ? 2.25 : 2.75,
    };
  }
  return { color: COLORS[entry.type], dashed: false, width: 2.5 };
}

/* Nome curto no desenho: notação da apostila (E_AN, V_an, I_Aa…). */
function entrySymbol(entry: PhasorEntry, elements: CircuitElement[], quantity: PhasorQuantity): SymbolName {
  const group = findElement(entry, elements)?.group;
  if (group) {
    return quantity === "voltage"
      ? phaseVoltageSymbol(group, group.role)
      : phaseCurrentSymbol(group, group.role);
  }
  return { base: entry.label, sub: "" };
}

function SymbolText({ symbol }: { symbol: SymbolName }) {
  return (
    <>
      {symbol.base}
      {symbol.sub ? (
        <tspan dy={3} fontSize={LABEL_FONT - 3}>
          {symbol.sub}
          <tspan dy={-3}>{"\u200b"}</tspan>
        </tspan>
      ) : null}
    </>
  );
}

interface DrawnPhasor {
  entry: PhasorEntry;
  startX: number;
  startY: number;
  tipX: number;
  tipY: number;
  style: EntryStyle;
  symbol: SymbolName;
  isSelected: boolean;
}

interface PlacedLabel {
  key: string;
  x: number;
  y: number;
  parts: SymbolName[];
  color: string;
  isSelected: boolean;
}

function textWidth(parts: SymbolName[]): number {
  const chars = parts.reduce((sum, part) => sum + part.base.length + part.sub.length * 0.8, 0);
  return chars * LABEL_FONT * 0.62 + (parts.length - 1) * 16 + 6;
}

/*
 * Rótulos sem sobreposição:
 *  - setas iguais (ex.: E_AN e V_an com neutro ligado) dividem um
 *    rótulo só ("E_AN = V_an");
 *  - cada rótulo tenta posições em volta da ponta (ou do meio, no
 *    modo soma) e fica na primeira que não cobre outro rótulo,
 *    outra ponta de seta ou a borda.
 */
function placeLabels(
  drawn: DrawnPhasor[],
  chained: boolean,
  obstacles: { x: number; y: number; w: number; h: number }[]
): PlacedLabel[] {
  const groups: DrawnPhasor[][] = [];
  drawn.forEach((item) => {
    const same = groups.find(
      (group) =>
        Math.hypot(group[0].tipX - item.tipX, group[0].tipY - item.tipY) < 3 &&
        Math.hypot(group[0].startX - item.startX, group[0].startY - item.startY) < 3
    );
    if (same) same.push(item);
    else groups.push([item]);
  });

  type Box = { x: number; y: number; w: number; h: number };
  const boxes: Box[] = [
    ...obstacles,
    ...drawn.map((item) => ({ x: item.tipX, y: item.tipY, w: 12, h: 12 })),
  ];
  const overlaps = (a: Box, b: Box) =>
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;

  const placed: PlacedLabel[] = [];

  groups.forEach((group) => {
    const head = group[0];
    const parts = group.map((item) => item.symbol);
    const w = textWidth(parts);
    const h = LABEL_FONT + 4;

    const dx = head.tipX - head.startX;
    const dy = head.tipY - head.startY;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;

    const anchorX = chained ? (head.startX + head.tipX) / 2 : head.tipX;
    const anchorY = chained ? (head.startY + head.tipY) / 2 : head.tipY;

    /* Direção preferida: além da ponta; no modo soma, para fora. */
    let baseAngle = Math.atan2(uy, ux);
    if (chained) {
      let nx = -uy;
      let ny = ux;
      if (nx * (anchorX - CENTER) + ny * (anchorY - CENTER) < 0) {
        nx = -nx;
        ny = -ny;
      }
      baseAngle = Math.atan2(ny, nx);
    }

    let best: Box | null = null;
    outer: for (const distance of [14, 24, 36, 50]) {
      for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
        const angle = baseAngle + turn;
        const reach = distance + (Math.abs(Math.cos(angle)) * w) / 2;
        const box: Box = {
          x: anchorX + Math.cos(angle) * reach,
          y: anchorY + Math.sin(angle) * (distance + h / 2 - 4),
          w,
          h,
        };
        const inside =
          box.x - w / 2 >= 2 && box.x + w / 2 <= SIZE - 2 && box.y - h / 2 >= 2 && box.y + h / 2 <= SIZE - 2;
        if (inside && !boxes.some((other) => overlaps(box, other))) {
          best = box;
          break outer;
        }
      }
    }

    if (!best) {
      const x = Math.min(SIZE - w / 2 - 2, Math.max(w / 2 + 2, anchorX + ux * (14 + w / 2)));
      const y = Math.min(SIZE - h / 2 - 2, Math.max(h / 2 + 2, anchorY + uy * 14));
      best = { x, y, w, h };
    }

    boxes.push(best);
    placed.push({
      key: head.entry.elementId,
      x: best.x,
      y: best.y,
      parts,
      color: head.style.color,
      isSelected: group.some((item) => item.isSelected),
    });
  });

  return placed;
}

export function PhasorDiagram({
  results,
  elements,
  selectedElementId,
}: PhasorDiagramProps) {
  const [quantity, setQuantity] =
    useState<PhasorQuantity>(
      "voltage"
    );

  const [isChained, setIsChained] =
    useState(false);

  const [show, setShow] = useState<"all" | "sources" | "loads">("all");

  /* Animação: todo o diagrama gira à frequência angular ω (câmera lenta). */
  const clock = useAnimationClock();
  const spin = clock.running ? clock.phase : 0;
  const cosSpin = Math.cos(spin);
  const sinSpin = Math.sin(spin);
  const rotate = (real: number, imaginary: number) => ({
    real: real * cosSpin - imaginary * sinSpin,
    imaginary: real * sinSpin + imaginary * cosSpin,
  });

  const entries =
    buildPhasorEntries(
      results,
      elements,
      quantity
    );

  const unit = UNITS[quantity];

  /* O modo soma só faz sentido para tensões (potenciais dos nós). */
  const chained =
    isChained &&
    quantity === "voltage";

  const maximum = Math.max(
    0,
    ...entries.map((entry) =>
      chained
        ? Math.max(
            Math.hypot(
              entry.startReal,
              entry.startImaginary
            ),
            Math.hypot(
              entry.startReal +
                entry.real,
              entry.startImaginary +
                entry.imaginary
            )
          )
        : entry.magnitude
    )
  );

  const scale = getNiceScale(
    maximum
  );

  const pixelsPerUnit =
    RADIUS / scale;

  /* Filtro (circuitos com gerador e carga): menos setas de uma vez. */
  const hasSources = entries.some((entry) => isSourceEntry(entry));
  const hasLoads = entries.some((entry) => !isSourceEntry(entry));
  const showFilter = hasSources && hasLoads;
  const visible = entries.filter((entry) =>
    !showFilter || show === "all" ? true : show === "sources" ? isSourceEntry(entry) : !isSourceEntry(entry)
  );

  const drawn = visible
    .filter((entry) => entry.magnitude > 1e-9)
    .map((entry) => {
      const start = rotate(chained ? entry.startReal : 0, chained ? entry.startImaginary : 0);
      const vector = rotate(entry.real, entry.imaginary);
      const startX = CENTER + start.real * pixelsPerUnit;
      const startY = CENTER - start.imaginary * pixelsPerUnit;
      return {
        entry,
        startX,
        startY,
        tipX: startX + vector.real * pixelsPerUnit,
        tipY: startY - vector.imaginary * pixelsPerUnit,
        style: entryStyle(entry, elements),
        symbol: entrySymbol(entry, elements, quantity),
        isSelected: entry.elementId === selectedElementId,
      };
    });

  const markerColors = [...new Set(drawn.map((item) => item.style.color))];
  /* Textos fixos (escala, Re, Im) também são obstáculos. */
  const obstacles = [
    ...[0.5, 1].map((fraction) => {
      const text = `${formatNumber(scale * fraction)} ${unit}`;
      const w = text.length * 8 + 4;
      return {
        x: CENTER - RADIUS * fraction * 0.7071 - 3 - w / 2,
        y: CENTER + RADIUS * fraction * 0.7071 + 7,
        w,
        h: 17,
      };
    }),
    { x: SIZE - 12, y: CENTER - 13, w: 24, h: 17 },
    { x: CENTER + 13, y: 7, w: 22, h: 17 },
  ];
  const labels = placeLabels(drawn, chained, obstacles);

  return (
    <section
      style={{
        marginBottom: "16px",
      }}
    >
      <h3
        style={{
          margin: "0 0 8px",
        }}
      >
        Diagrama Fasorial
        <span style={{ float: "right", fontSize: "13px", fontWeight: 400 }}>
          <AnimateToggle />
        </span>
      </h3>

      <div
        style={{
          display: "flex",
          justifyContent:
            "center",
          gap: "8px",
          marginBottom: "8px",
        }}
      >
        {(
          [
            ["voltage", "Tensões"],
            ["current", "Correntes"],
          ] as const
        ).map(([key, text]) => (
          <button
            key={key}
            type="button"
            onClick={() =>
              setQuantity(key)
            }
            style={{
              fontWeight:
                quantity === key
                  ? 700
                  : 400,
              background:
                quantity === key
                  ? "#dbeafe"
                  : undefined,
            }}
          >
            {text}
          </button>
        ))}
      </div>

      {quantity === "voltage" ? (
        <div
          style={{
            display: "flex",
            justifyContent:
              "center",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          {(
            [
              [false, "Origem comum"],
              [true, "Soma (ponta a ponta)"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={text}
              type="button"
              onClick={() =>
                setIsChained(value)
              }
              style={{
                fontSize: "12px",
                fontWeight:
                  isChained === value
                    ? 700
                    : 400,
                background:
                  isChained === value
                    ? "#dbeafe"
                    : undefined,
              }}
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}

      {showFilter ? (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          {(
            [
              ["all", "Tudo"],
              ["sources", "Geradores"],
              ["loads", "Cargas"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              onClick={() => setShow(value)}
              style={{
                fontSize: "12px",
                fontWeight: show === value ? 700 : 400,
                background: show === value ? "#dbeafe" : undefined,
              }}
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}

      {entries.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            color: "#6b7280",
          }}
        >
          Sem fasores: o circuito
          precisa estar fechado.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            width="100%"
            style={{
              maxWidth: "360px",
              display: "block",
              margin: "0 auto",
            }}
            role="img"
            aria-label="Diagrama fasorial"
          >
            <defs>
              {markerColors.map((color) => (
                <marker
                  key={color}
                  id={`phasor-arrow-${markerId(color)}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerUnits="userSpaceOnUse"
                  markerWidth="14"
                  markerHeight="14"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
                </marker>
              ))}
            </defs>

            {[0.5, 1].map(
              (fraction) => (
                <g key={fraction}>
                  <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={
                      RADIUS *
                      fraction
                    }
                    fill="none"
                    stroke="#d1d5db"
                    strokeDasharray="3 3"
                  />

                  <text
                    x={
                      CENTER -
                      RADIUS *
                        fraction *
                        0.7071 -
                      3
                    }
                    y={
                      CENTER +
                      RADIUS *
                        fraction *
                        0.7071 +
                      12
                    }
                    fontSize="14"
                    textAnchor="end"
                    fill="#6b7280"
                  >
                    {formatNumber(
                      scale *
                        fraction
                    )}{" "}
                    {unit}
                  </text>
                </g>
              )
            )}

            <line
              x1={CENTER - RADIUS - 10}
              y1={CENTER}
              x2={CENTER + RADIUS + 10}
              y2={CENTER}
              stroke="#6b7280"
            />

            <line
              x1={CENTER}
              y1={CENTER + RADIUS + 10}
              x2={CENTER}
              y2={CENTER - RADIUS - 10}
              stroke="#6b7280"
            />

            <text
              x={SIZE - 2}
              y={CENTER - 8}
              fontSize="14"
              textAnchor="end"
              fill="#6b7280"
            >
              Re
            </text>

            <text
              x={CENTER + 4}
              y={12}
              fontSize="14"
              fill="#6b7280"
            >
              Im
            </text>

            {drawn.map((item) => (
              <g key={item.entry.elementId}>
                <line
                  x1={item.startX}
                  y1={item.startY}
                  x2={item.tipX}
                  y2={item.tipY}
                  stroke={item.style.color}
                  strokeWidth={item.style.width + (item.isSelected ? 1.5 : 0)}
                  strokeDasharray={item.style.dashed ? "7 4" : undefined}
                  markerEnd={`url(#phasor-arrow-${markerId(item.style.color)})`}
                />
                {clock.running ? (
                  <g pointerEvents="none">
                    <line
                      x1={item.tipX}
                      y1={item.tipY}
                      x2={item.tipX}
                      y2={CENTER}
                      stroke={item.style.color}
                      strokeOpacity="0.55"
                      strokeDasharray="3 3"
                    />
                    <circle cx={item.tipX} cy={CENTER} r="4" fill="#fff" stroke={item.style.color} strokeWidth="2" />
                  </g>
                ) : null}
              </g>
            ))}

            {labels.map((label) => (
              <text
                key={label.key}
                x={label.x}
                y={label.y + 4.5}
                fontSize={LABEL_FONT}
                fontWeight={label.isSelected ? 800 : 700}
                textAnchor="middle"
                fill={label.color}
                stroke="#fff"
                strokeWidth={4}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {label.parts.map((part, index) => (
                  <tspan key={index}>
                    {index > 0 ? <tspan fill="#6b7280"> = </tspan> : null}
                    <SymbolText symbol={part} />
                  </tspan>
                ))}
              </text>
            ))}
          </svg>

          <table
            style={{
              margin: "8px auto 0",
              fontSize: "13px",
              borderCollapse: "collapse",
            }}
          >
            <tbody>
              {visible.map((entry) => {
                const style = entryStyle(entry, elements);
                const symbol = entrySymbol(entry, elements, quantity);
                return (
                  <tr
                    key={entry.elementId}
                    style={{ fontWeight: entry.elementId === selectedElementId ? 700 : 400 }}
                  >
                    <td style={{ paddingRight: "6px" }}>
                      <svg width="22" height="10" aria-hidden="true">
                        <line
                          x1="1"
                          y1="5"
                          x2="21"
                          y2="5"
                          stroke={style.color}
                          strokeWidth="2.5"
                          strokeDasharray={style.dashed ? "5 3" : undefined}
                        />
                      </svg>
                    </td>
                    <td style={{ color: style.color, fontWeight: 700, paddingRight: "8px", textAlign: "left" }}>
                      {symbol.sub ? (
                        <>
                          {symbol.base}
                          <sub>{symbol.sub}</sub>
                        </>
                      ) : (
                        symbol.base
                      )}
                    </td>
                    <td style={{ color: "#6b7280", paddingRight: "10px", textAlign: "left" }}>
                      {symbol.sub ? entry.label : ""}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {entry.magnitude.toFixed(2)} {unit} ∠ {(Math.abs(entry.angleDegrees) < 0.05 ? 0 : entry.angleDegrees).toFixed(1)}°
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
