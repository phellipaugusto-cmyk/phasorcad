import { useEffect, useRef, useState } from "react";
import { registerDialogs, type ConfirmOptions } from "./dialogs";
import "./dialogs.css";

interface Pending extends ConfirmOptions {
  /* Aviso: um botão só ("OK"). */
  isNotice: boolean;
  resolve: (answer: boolean) => void;
}

/*
 * Janela de confirmação do app, no estilo de alerta do celular:
 * título, explicação e botões ocupando a largura. Esc, "Cancelar" ou
 * toque fora respondem "não"; Enter confirma.
 */
export function DialogHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  const actionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const ask = (options: ConfirmOptions, isNotice: boolean) =>
      new Promise<boolean>((resolve) => {
        setPending((current) => {
          current?.resolve(false);
          return { ...options, isNotice, resolve };
        });
      });

    registerDialogs(
      (options) => ask(options, false),
      (options) => ask({ ...options, actionLabel: "OK" }, true).then(() => undefined)
    );

    return () => registerDialogs(null, null);
  }, []);

  useEffect(() => {
    if (!pending) {
      return;
    }

    actionRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(false);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close(answer: boolean) {
    pending?.resolve(answer);
    setPending(null);
  }

  if (!pending) {
    return null;
  }

  return (
    <div className="dlg-backdrop" onClick={() => close(false)}>
      <div
        className="dlg"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        aria-describedby="dlg-text"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="dlg-title" className="dlg-title">
          {pending.title}
        </h2>
        <p id="dlg-text" className="dlg-text">
          {pending.description}
        </p>
        <div className="dlg-actions">
          <button
            ref={actionRef}
            type="button"
            className={`dlg-btn dlg-primary${pending.isDestructive ? " dlg-danger" : ""}`}
            onClick={() => close(true)}
          >
            {pending.actionLabel ?? "Continuar"}
          </button>
          {pending.isNotice ? null : (
            <button type="button" className="dlg-btn dlg-cancel" onClick={() => close(false)}>
              Cancelar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
