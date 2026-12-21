import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { CircleAlert } from "lucide-react";
import { cx } from "@/lib/cx";

const BOX =
  "w-full rounded-input bg-surface px-4 text-body text-basalt ring-1 ring-line placeholder:text-text-soft " +
  "focus:outline-none focus:ring-2 focus:ring-basalt aria-invalid:ring-2 aria-invalid:ring-error";

function FieldShell({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-bold text-basalt">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="flex items-center gap-1 text-caption font-bold text-error">
          <CircleAlert aria-hidden size={14} strokeWidth={2.4} />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-caption text-text-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** 한 줄 입력창 */
export function TextField({
  label,
  hint,
  error,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-msg` : undefined}
        className={cx(BOX, "h-12", className)}
        {...rest}
      />
    </FieldShell>
  );
}

/** 여러 줄 입력창 */
export function TextArea({
  label,
  hint,
  error,
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-msg` : undefined}
        className={cx(BOX, "min-h-28 resize-none py-3", className)}
        {...rest}
      />
    </FieldShell>
  );
}
