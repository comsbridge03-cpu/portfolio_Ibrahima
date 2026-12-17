import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ContentEditorField {
  name: string;
  label: string;
  type?: "text" | "email" | "url" | "textarea" | "list" | "number" | "select";
  required?: boolean;
  optional?: boolean;
  placeholder?: string;
  helperText?: string;
  options?: Array<{ value: string; label: string }>;
}

interface ContentEditorDialogProps {
  open: boolean;
  title: string;
  description: string;
  fields: ContentEditorField[];
  initialValues: Record<string, unknown>;
  saving: boolean;
  children?: ReactNode;
  onOpenChange: (open: boolean) => void;
  onSave: (value: Record<string, unknown>) => Promise<boolean>;
}

export function ContentEditorDialog({
  open,
  title,
  description,
  fields,
  initialValues,
  saving,
  children,
  onOpenChange,
  onSave,
}: ContentEditorDialogProps) {
  const [values, setValues] = useState(() => toStringValues(initialValues, fields));
  const initialValuesKey = JSON.stringify(toStringValues(initialValues, fields));

  useEffect(() => {
    if (open) setValues(JSON.parse(initialValuesKey));
  }, [initialValuesKey, open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value: Record<string, unknown> = {};

    fields.forEach((field) => {
      const rawValue = values[field.name] ?? "";
      if (field.optional && rawValue.trim() === "") return;

      switch (field.type) {
        case "list":
          value[field.name] = rawValue
            .split(/\r?\n/)
            .map((item) => item.trim())
            .filter(Boolean);
          break;
        case "number":
          value[field.name] = rawValue.trim() === "" ? undefined : Number(rawValue);
          break;
        default:
          value[field.name] = rawValue.trim();
      }
    });

    if (await onSave(value)) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-slate-200 bg-white text-slate-900">
        <DialogHeader className="pr-8">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const value = values[field.name] ?? "";
              const wide = field.type === "textarea" || field.type === "list";
              const commonClass =
                "mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#1C398F] focus:ring-2 focus:ring-[#1C398F]/20";

              return (
                <label
                  className={`block text-sm font-medium text-slate-700 ${wide ? "sm:col-span-2" : ""}`}
                  htmlFor={`content-field-${field.name}`}
                  key={field.name}
                >
                  {field.label}
                  {field.type === "textarea" || field.type === "list" ? (
                    <textarea
                      className={`${commonClass} min-h-24 resize-y`}
                      id={`content-field-${field.name}`}
                      onChange={(event) => {
                        const nextValue = event.currentTarget.value;
                        setValues((current) => ({
                          ...current,
                          [field.name]: nextValue,
                        }));
                      }}
                      placeholder={field.placeholder}
                      required={field.required}
                      value={value}
                    />
                  ) : field.type === "select" ? (
                    <select
                      className={commonClass}
                      id={`content-field-${field.name}`}
                      onChange={(event) => {
                        const nextValue = event.currentTarget.value;
                        setValues((current) => ({
                          ...current,
                          [field.name]: nextValue,
                        }));
                      }}
                      required={field.required}
                      value={value}
                    >
                      {field.optional && <option value="">Aucun</option>}
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={commonClass}
                      id={`content-field-${field.name}`}
                      max={field.type === "number" ? Number.MAX_SAFE_INTEGER : undefined}
                      min={field.type === "number" ? 1 : undefined}
                      onChange={(event) => {
                        const nextValue = event.currentTarget.value;
                        setValues((current) => ({
                          ...current,
                          [field.name]: nextValue,
                        }));
                      }}
                      placeholder={field.placeholder}
                      required={field.required}
                      type={field.type === "number" ? "number" : (field.type ?? "text")}
                      value={value}
                    />
                  )}
                  {field.helperText && (
                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      {field.helperText}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
          {children}
          <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={() => onOpenChange(false)}
              type="button"
            >
              Annuler
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function toStringValues(initialValues: Record<string, unknown>, fields: ContentEditorField[]) {
  return Object.fromEntries(
    fields.map((field) => {
      const value = initialValues[field.name];
      return [
        field.name,
        field.type === "list" && Array.isArray(value)
          ? value.join("\n")
          : value === undefined
            ? ""
            : String(value),
      ];
    }),
  );
}
