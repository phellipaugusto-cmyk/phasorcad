/*
 * Diálogos do app (piloto Astryx).
 *
 * O editor pede confirmação por estas funções; o <DialogHost/>
 * (montado dentro do tema) registra a implementação com o
 * AlertDialog do Astryx. Sem o host, cai no window.confirm/alert.
 */

export interface ConfirmOptions {
  title: string;
  description: string;
  actionLabel?: string;
  /* Ação que descarta algo (ex.: novo circuito): botão vermelho. */
  isDestructive?: boolean;
}

export interface NoticeOptions {
  title: string;
  description: string;
}

type ConfirmImpl = (options: ConfirmOptions) => Promise<boolean>;
type NoticeImpl = (options: NoticeOptions) => Promise<void>;

let confirmImpl: ConfirmImpl | null = null;
let noticeImpl: NoticeImpl | null = null;

export function registerDialogs(confirm: ConfirmImpl | null, notice: NoticeImpl | null) {
  confirmImpl = confirm;
  noticeImpl = notice;
}

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return confirmImpl
    ? confirmImpl(options)
    : Promise.resolve(window.confirm(`${options.title}\n\n${options.description}`));
}

export function showNotice(options: NoticeOptions): Promise<void> {
  if (noticeImpl) {
    return noticeImpl(options);
  }

  window.alert(`${options.title}\n\n${options.description}`);
  return Promise.resolve();
}
