"use client";

import { useState } from "react";
import {
  EnvelopeSimple,
  Phone,
  SoccerBall,
  PaperPlaneTilt,
  CheckCircle,
  WarningCircle,
  Buildings,
} from "@phosphor-icons/react";
import { requestManagerAccount } from "@/services/auth.service";

export function Footer() {
  const contactEmail = process.env.NEXT_PUBLIC_ADMIN_CONTACT_EMAIL?.trim() || "reservationdufoot@gmail.com";
  const contactPhone = process.env.NEXT_PUBLIC_ADMIN_CONTACT_PHONE?.trim();

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFeedback({ type: "error", text: "Veuillez remplir tous les champs." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestManagerAccount({
        email: trimmedEmail,
        fullName: trimmedName,
        message: trimmedMessage,
      });
      setFeedback({
        type: "success",
        text: res.message || `Demande envoyée à ${contactEmail}.`,
      });
      setEmail("");
      setFullName("");
      setMessage("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erreur lors de l'envoi de la demande.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="w-full border-t border-craie/10 bg-encre/60 backdrop-blur-xl py-12 px-4 sm:px-6 mt-16 relative z-10">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Brand & Contact */}
        <div className="lg:col-span-4 space-y-4 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-2">
            <div className="w-7 h-7 rounded-lg bg-vert-projecteur text-encre flex items-center justify-center font-black">
              <SoccerBall size={16} weight="fill" />
            </div>
            <span className="font-display text-xl font-black text-craie tracking-tight uppercase">
              FOOT<span className="text-vert-projecteur">BOOK</span>
            </span>
          </div>
          <p className="text-xs text-craie/60 leading-relaxed font-sans">
            La plateforme sportive de référence pour réserver vos terrains et gérer vos matchs en toute simplicité.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs font-mono text-craie/75 pt-1">
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex items-center gap-1.5 hover:text-vert-projecteur transition-colors"
            >
              <EnvelopeSimple size={14} weight="bold" className="text-vert-projecteur" />
              {contactEmail}
            </a>
            {contactPhone && (
              <a
                href={`tel:${contactPhone}`}
                className="inline-flex items-center gap-1.5 hover:text-vert-projecteur transition-colors"
              >
                <Phone size={14} weight="bold" className="text-vert-projecteur" />
                {contactPhone}
              </a>
            )}
          </div>
        </div>

        {/* Petit formulaire de demande de compte Gérant */}
        <div className="lg:col-span-5 rounded-2xl border border-craie/15 bg-nuit-pelouse/70 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Buildings size={16} weight="bold" className="text-vert-projecteur shrink-0" />
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-vert-projecteur">
              Demander un compte Gérant
            </p>
          </div>
          <p className="text-[11px] font-sans text-craie/60">
            Vous gérez un complexe sportif ? Envoyez votre email pour recevoir vos accès par l&apos;administrateur.
          </p>

          {feedback && (
            <div
              className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-start gap-1.5 ${
                feedback.type === "success"
                  ? "border-vert-projecteur/50 bg-vert-projecteur/10 text-vert-projecteur"
                  : "border-orange-sifflet/50 bg-orange-sifflet/10 text-orange-sifflet"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle size={14} weight="bold" className="shrink-0 mt-0.5" />
              ) : (
                <WarningCircle size={14} weight="bold" className="shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nom complet *"
                className="w-full rounded-lg bg-encre/80 border border-craie/15 px-3 py-2 text-xs text-craie font-mono placeholder:text-craie/35 focus:outline-none focus:border-vert-projecteur"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Adresse email *"
                className="w-full rounded-lg bg-encre/80 border border-craie/15 px-3 py-2 text-xs text-craie font-mono placeholder:text-craie/35 focus:outline-none focus:border-vert-projecteur"
              />
            </div>

            <textarea
              required
              rows={3}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Expliquez pourquoi vous méritez un compte gérant (votre complexe, ville, nombre de terrains...) *"
              className="w-full rounded-lg bg-encre/80 border border-craie/15 px-3 py-2 text-xs text-craie font-mono placeholder:text-craie/35 focus:outline-none focus:border-vert-projecteur resize-none"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-vert-projecteur text-encre font-mono font-bold text-xs uppercase px-4 py-2 hover:brightness-110 disabled:opacity-50 transition cursor-pointer shrink-0"
              >
                <PaperPlaneTilt size={14} weight="bold" />
                {submitting ? "Envoi…" : "Envoyer la demande"}
              </button>
            </div>
          </form>
        </div>

        {/* Copyright */}
        <div className="lg:col-span-3 text-xs font-mono text-craie/40 space-y-1 text-center lg:text-right">
          <p>© {new Date().getFullYear()} FootBook. Tous droits réservés.</p>
          <p className="text-[11px] text-craie/30">Conçu pour les clubs &amp; passionnés de football</p>
        </div>
      </div>
    </footer>
  );
}
