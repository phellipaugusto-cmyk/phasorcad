import { useEffect, useRef } from "react";
import { useImperativeAlertDialog } from "@astryxdesign/core";
import { registerDialogs, type ConfirmOptions, type NoticeOptions } from "./dialogs";

/*
 * Liga as confirmações do editor ao AlertDialog do Astryx: no
 * celular ele aparece como um alerta do iOS, com os botões ocupando
 * a largura toda; Esc ou "Cancelar" respondem "não".
 */
export function DialogHost() {
  const alert = useImperativeAlertDialog();
  const alertRef = useRef(alert);
  alertRef.current = alert;

  useEffect(() => {
    const confirm = (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        let answered = false;
        const answer = (value: boolean) => {
          if (!answered) {
            answered = true;
            resolve(value);
          }
        };

        alertRef.current.show({
          title: options.title,
          description: options.description,
          actionLabel: options.actionLabel ?? "Continuar",
          cancelLabel: "Cancelar",
          actionVariant: options.isDestructive ? "destructive" : "primary",
          onAction: () => {
            answer(true);
            alertRef.current.hide();
          },
        });

        /*
         * "Cancelar", Esc ou toque fora fecham sem chamar onAction:
         * assim que o diálogo (já aberto) fechar, a resposta é "não".
         */
        let seenOpen = false;
        const timer = window.setInterval(() => {
          if (alertRef.current.isOpen) {
            seenOpen = true;
          } else if (seenOpen) {
            window.clearInterval(timer);
            answer(false);
          }
        }, 100);
      });

    const notice = (options: NoticeOptions) =>
      confirm({ ...options, actionLabel: "OK" }).then(() => undefined);

    registerDialogs(confirm, notice);
    return () => registerDialogs(null, null);
  }, []);

  return <>{alert.element}</>;
}
