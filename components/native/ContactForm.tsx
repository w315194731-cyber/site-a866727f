"use client";

import { useState } from "react";

type Props = {
  labels: {
    email: string;
    message: string;
    submit: string;
    hint: string;
    sending: string;
    sent: string;
    failed: string;
  };
};

export function ContactForm({ labels }: Props) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, message, page: "/contact/" }),
      });
      if (!response.ok) throw new Error(`contact ${response.status}`);
      setStatus("sent");
      setMessage("");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={send}>
      <label className="form-field">
        <span className="form-label">{labels.email}</span>
        <input
          className="form-input"
          type="email"
          name="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label className="form-field">
        <span className="form-label">{labels.message}</span>
        <textarea
          className="form-textarea"
          name="message"
          required
          rows={7}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </label>
      <button className="ss-primary form-submit" type="submit" aria-busy={status === "sending"}>
        {status === "sending" ? labels.sending : labels.submit}
      </button>
      <p className="form-hint">{labels.hint}</p>
      <p className="form-status" data-shipsite-status role="status" aria-live="polite">
        {status === "sent" ? labels.sent : null}
        {status === "failed" ? labels.failed : null}
      </p>
    </form>
  );
}

export default ContactForm;
