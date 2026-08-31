"use client";

import { useActionState, useState } from "react";
import type { AuthFormState } from "@/lib/actions/auth";
import styles from "./CredentialsForm.module.css";

interface CredentialsFormProps {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
}

const INITIAL_STATE: AuthFormState = { error: "" };

export function CredentialsForm({ action, submitLabel, passwordAutoComplete }: CredentialsFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
  const invalid = state.error.length > 0;
  // Controlled so a failed submission (which resets uncontrolled form
  // fields) doesn't also force the user to retype their email.
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${styles.input} ${invalid ? styles.invalid : ""}`}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.fieldLabel}>Password</span>
        <input
          name="password"
          type="password"
          autoComplete={passwordAutoComplete}
          placeholder="••••••••"
          required
          className={`${styles.input} ${invalid ? styles.invalid : ""}`}
        />
      </label>

      {invalid && (
        <div className={styles.errorBanner}>
          <span className={styles.errorMark}>!</span>
          <span>{state.error}</span>
        </div>
      )}

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
