import { cloneElement, isValidElement, useEffect, useId, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode, ReactElement } from "react";

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
}) {
  return <button type="button" {...props} className={`button button--${variant} ${className}`} />;
}
export function Dialog({
  title,
  children,
  footer,
  onClose,
  busy = false,
  dirty = false,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  busy?: boolean;
  dirty?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  const close = () => {
    if (!busy && (!dirty || window.confirm("¿Descartar los cambios sin guardar?"))) onClose();
  };
  useEffect(() => {
    const dialog = ref.current!;
    const old = document.activeElement as HTMLElement | null;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("input:not([type=checkbox]), select")?.focus();
    return () => {
      dialog.close();
      old?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={label}
      onCancel={e => {
        e.preventDefault();
        close();
      }}
    >
      <header className="dialog-header">
        <h2 id={label}>{title}</h2>
        <Button variant="quiet" aria-label="Cerrar" disabled={busy} onClick={close}>
          ✕
        </Button>
      </header>
      <div className="dialog-body">{children}</div>
      {footer && <footer className="dialog-footer">{footer}</footer>}
    </dialog>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  const id = useId();
  // Explicit programmatic label; help text is a description, not part of the name.
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<{ id?: string; "aria-describedby"?: string }>, {
        id,
        "aria-describedby": hint ? id + "-hint" : undefined,
      })
    : children;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {control}
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}
export function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
