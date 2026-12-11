"use client";

// The contact form: posts to the site's own Worker route
// (POST /api/_site/contact, backend-contract.md) and writes the outcome into
// the status line the platform's probes read. Every word it shows comes from
// lib/ui-strings by key.

import { useState, type FormEvent } from "react";
import { type UiStrings } from "../../lib/ui-strings";

type Status = "idle" | "sending" | "ok" | "invalid" | "rate_limited" | "error";

export function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    if (!email.trim() || !message.trim()) {
      setStatus("invalid");
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (response.ok && data?.ok) {
        setStatus("ok");
        setName("");
        setEmail("");
        setMessage("");
      } else if (data?.error === "rate_limited") {
        setStatus("rate_limited");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  const statusText =
    status === "sending" ? t.contactSending
    : status === "ok" ? t.contactOk
    : status === "invalid" ? t.contactInvalid
    : status === "rate_limited" ? t.contactRateLimited
    : status === "error" ? t.contactFail
    : "";

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit} noValidate>
      <div>
        <label htmlFor="contact-name">{t.contactName}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          maxLength={200}
          autoComplete="name"
          placeholder={t.contactNamePh}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div>
        <label htmlFor="contact-email">{t.contactEmail}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder={t.contactEmailPh}
          value={email}
          aria-invalid={status === "invalid" && !email.trim() ? true : undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <label htmlFor="contact-message">{t.contactMessage}</label>
        <textarea
          id="contact-message"
          name="message"
          required
          maxLength={4000}
          rows={6}
          placeholder={t.contactMessagePh}
          value={message}
          aria-invalid={status === "invalid" && !message.trim() ? true : undefined}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      <button type="submit" className="ss-primary" aria-busy={status === "sending" || undefined}>
        {status === "sending" ? t.contactSending : t.contactSend}
      </button>
      <p
        className="contact-status"
        data-shipsite-status
        role="status"
        aria-live="polite"
        data-ok={status === "ok" ? "true" : status === "idle" ? undefined : "false"}
      >
        {statusText}
      </p>
    </form>
  );
}
