import { AlertCircle, Info } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

type Field = "nom" | "email" | "message";
const REQUIRED = "Ce champ est obligatoire.";

function validate(v: Record<Field, string>) {
  const e: Partial<Record<Field, string>> = {};
  if (!v.nom.trim()) e.nom = REQUIRED;
  if (!v.email.trim()) e.email = REQUIRED;
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = "Saisissez une adresse e-mail valide, par exemple nom@domaine.com.";
  if (!v.message.trim()) e.message = REQUIRED;
  else if (v.message.trim().length < 10)
    e.message = "Votre message doit contenir au moins 10 caractères.";
  return e;
}

export function ContactForm() {
  const [values, setValues] = useState<Record<Field, string>>({ nom: "", email: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "pending">("idle");
  const startedAt = useRef(Date.now());

  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const e = validate(values);
    setErrors(e);
    if (Object.keys(e).length) return;
    // Étape 2 : envoi réel côté serveur (anti-spam, limite par minute).
    setStatus("pending");
  };

  const field = (name: Field, label: string, max: number, type = "text") => {
    const err = errors[name];
    const common = {
      id: `f-${name}`,
      name,
      value: values[name],
      maxLength: max,
      required: true,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `f-${name}-err` : undefined,
      onChange: (e: { target: { value: string } }) =>
        setValues((v) => ({ ...v, [name]: e.target.value })),
      className:
        "w-full rounded-lg border border-input bg-card px-3 py-3 text-base text-foreground placeholder:text-muted-foreground",
    };
    return (
      <div>
        <label htmlFor={`f-${name}`} className="mb-1 block text-sm font-medium">
          {label} <span className="text-muted-foreground">(obligatoire)</span>
        </label>
        {name === "message" ? (
          <textarea rows={5} {...common} />
        ) : (
          <input type={type} autoComplete={name === "nom" ? "name" : "email"} {...common} />
        )}
        {err && (
          <p
            id={`f-${name}-err`}
            className="mt-1 flex items-center gap-1.5 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card"
    >
      {field("nom", "Nom", 100)}
      {field("email", "E-mail", 200, "email")}
      {field("message", "Message", 2000)}
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="f-site">Site web</label>
        <input id="f-site" name="site" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="started" value={startedAt.current} />
      <button
        type="submit"
        disabled={status === "pending"}
        className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        Vérifier le formulaire
      </button>
      <div role="status" aria-live="polite">
        {status === "pending" && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Info className="h-4 w-4 shrink-0" aria-hidden /> Votre message n’a pas été envoyé : ce
            formulaire n’est pas encore opérationnel. Vous pouvez me joindre par e-mail ou sur
            WhatsApp.
          </p>
        )}
      </div>
    </form>
  );
}
