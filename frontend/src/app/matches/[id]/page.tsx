"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Ticket,
  CheckCircle,
  WarningCircle,
  MapPin,
  Users,
  Crown,
  User as UserIcon,
  SoccerBall,
  ArrowRight,
  Phone,
  Lightning,
  Car,
  Lockers,
  Note,
} from "@phosphor-icons/react";
import { useAuth, ProtectedRoute } from "@/context/AuthContext";
import { getMatchById, cancelMatch } from "@/services/matches.service";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { FieldPhoto } from "@/components/ui/FieldPhoto";
import { formatDateTime, formatDate, money } from "@/lib/format";
import { formatFieldType, formatSurface } from "@/lib/utils";
import type { BookingStatus, MatchPlayerSummary } from "@/lib/types";

interface Props {
  params: Promise<{ id: string }>;
}

const BOOKING_STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; variant: "pending" | "confirmed" | "cancelled" | "default" }
> = {
  PENDING: { label: "En attente", variant: "pending" },
  CONFIRMED: { label: "Confirmée", variant: "confirmed" },
  REJECTED: { label: "Refusée", variant: "cancelled" },
  CANCELLED: { label: "Annulée", variant: "cancelled" },
};

function TeamRosterCard({
  title,
  teamLabel,
  logoUrl,
  maxMembers = 11,
  members = [],
}: {
  title: string;
  teamLabel: string;
  logoUrl?: string | null;
  maxMembers?: number;
  members?: MatchPlayerSummary[];
}) {
  return (
    <div className="rounded-2xl border border-craie/10 bg-nuit-pelouse/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-craie/10 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamLogo logoUrl={logoUrl} teamName={title} sizeClass="w-10 h-10" textSizeClass="text-xs" />
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-widest text-craie/40 block">
              {teamLabel}
            </span>
            <h3 className="font-display font-black text-lg uppercase text-craie truncate">
              {title}
            </h3>
          </div>
        </div>
        <span className="font-mono text-xs text-craie/60 bg-craie/5 px-2.5 py-1 rounded-full shrink-0">
          {members.length} / {maxMembers}
        </span>
      </div>

      {members.length === 0 ? (
        <p className="font-mono text-xs text-craie/40 py-2">
          Aucun joueur enregistré.
        </p>
      ) : (
        <ul className="space-y-2">
          {members.map((member) => {
            const initials = `${member.firstName?.[0] ?? ""}${member.lastName?.[0] ?? ""}`.toUpperCase() || "?";
            const isCaptain = member.role === "CAPTAIN";
            return (
              <li
                key={member.userId}
                className="flex items-center justify-between gap-2 rounded-xl bg-encre/60 px-3 py-2 border border-craie/5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-vert-projecteur/15 border border-vert-projecteur/30 flex items-center justify-center font-mono text-[11px] font-bold text-vert-projecteur shrink-0">
                    {initials}
                  </div>
                  <span className="font-sans text-sm text-craie truncate">
                    {member.firstName} {member.lastName}
                  </span>
                </div>
                {isCaptain && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-orange-sifflet bg-orange-sifflet/10 border border-orange-sifflet/25 px-2 py-0.5 rounded-full shrink-0">
                    <Crown size={12} weight="fill" />
                    Capitaine
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MatchDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, isAdmin, isAuthenticated } = useAuth();
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  const { data: match, isLoading, error } = useQuery({
    queryKey: ["match", id],
    queryFn: () => getMatchById(id),
    enabled: Boolean(id) && isAuthenticated,
  });

  const cancelMut = useMutation({
    mutationFn: () => cancelMatch(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["match", id] });
      qc.invalidateQueries({ queryKey: ["my-matches"] });
      setFeedback({ text: "Match et réservation associée annulés avec succès." });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Erreur lors de l'annulation du match";
      setFeedback({ text: msg, error: true });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-nuit-pelouse flex items-center justify-center p-4">
        <p className="font-mono text-sm text-vert-projecteur animate-pulse">Chargement du match…</p>
      </div>
    );
  }

  if (error || !match) {
    const errMsg = error instanceof Error ? error.message : "Match introuvable ou non autorisé.";
    return (
      <div className="min-h-screen bg-nuit-pelouse flex flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="font-display text-craie/20 text-7xl">404</div>
        <p className="font-mono text-sm text-craie/60">{errMsg}</p>
        <Button variant="ghost" onClick={() => router.push("/matches")}>
          Retour à mes matchs
        </Button>
      </div>
    );
  }

  const isCreator = match.creatorId === user?.id;
  const isPlanned = match.status === "PLANNED";
  const endAtIso = match.startAt
    ? new Date(new Date(match.startAt).getTime() + match.durationMinutes * 60_000).toISOString()
    : undefined;
  const bookingStatusInfo = match.booking
    ? BOOKING_STATUS_CONFIG[match.booking.status] ?? { label: match.booking.status, variant: "default" as const }
    : null;
  const totalPlayers = (match.homeTeamMembers?.length ?? 0) + (match.awayTeamMembers?.length ?? 0);

  return (
    <div className="min-h-screen bg-nuit-pelouse pb-24 text-craie">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <button
          onClick={() => router.push("/matches")}
          className="inline-flex items-center gap-2 text-craie/50 hover:text-craie font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} weight="bold" />
          <span>Mes matchs</span>
        </button>

        {feedback && (
          <div
            className={`p-4 rounded-2xl border font-mono text-xs flex items-center gap-3 backdrop-blur-md ${
              feedback.error
                ? "border-orange-sifflet/40 bg-orange-sifflet/10 text-orange-sifflet"
                : "border-vert-projecteur/40 bg-vert-projecteur/10 text-vert-projecteur"
            }`}
          >
            {feedback.error ? <WarningCircle size={20} weight="bold" /> : <CheckCircle size={20} weight="bold" />}
            <span className="font-sans text-sm">{feedback.text}</span>
          </div>
        )}

        <div className="rounded-3xl border border-craie/10 bg-encre/80 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-craie/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Badge
                variant={
                  match.status === "PLANNED"
                    ? "confirmed"
                    : match.status === "FINISHED"
                    ? "default"
                    : "cancelled"
                }
              >
                {match.status === "PLANNED" ? "Prévu" : match.status === "FINISHED" ? "Terminé" : "Annulé"}
              </Badge>
              <span className="font-mono text-xs text-craie/60 bg-craie/5 px-2.5 py-0.5 rounded-full">
                {totalPlayers} joueur{totalPlayers > 1 ? "s" : ""} mobilisés
              </span>
            </div>
            <span className="font-mono text-xs text-craie/40">
              Organisé le {formatDate(match.createdAt)}
            </span>
          </div>

          {/* Stadium Arena Card */}
          <div className="rounded-2xl bg-nuit-pelouse/90 border border-craie/10 p-6 flex flex-col sm:flex-row items-center justify-center gap-6 text-center">
            <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
              <TeamLogo
                logoUrl={match.homeTeamLogoUrl}
                teamName={match.homeTeamName}
                sizeClass="w-16 h-16"
                textSizeClass="text-lg"
              />
              <div className="font-display font-black text-2xl sm:text-3xl uppercase text-craie truncate max-w-full">
                {match.homeTeamName}
              </div>
              <span className="font-mono text-[11px] text-craie/50">
                Domicile · {match.homeTeamMembers?.length ?? 0}/{match.homeTeamMaxMembers ?? 11}
              </span>
            </div>

            <div className="px-4 py-1.5 rounded-full bg-orange-sifflet/15 border border-orange-sifflet/30 font-mono text-sm font-black text-orange-sifflet shrink-0">
              VS
            </div>

            <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
              <TeamLogo
                logoUrl={match.awayTeamLogoUrl}
                teamName={match.awayTeamName}
                sizeClass="w-16 h-16"
                textSizeClass="text-lg"
              />
              <div className="font-display font-black text-2xl sm:text-3xl uppercase text-craie truncate max-w-full">
                {match.awayTeamName}
              </div>
              <span className="font-mono text-[11px] text-craie/50">
                Extérieur · {match.awayTeamMembers?.length ?? 0}/{match.awayTeamMaxMembers ?? 11}
              </span>
            </div>
          </div>

          {/* Informations générales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-craie/10 pt-4 font-mono text-xs">
            <div className="space-y-1">
              <span className="text-craie/40 uppercase block">Coup d&apos;envoi</span>
              <span className="text-craie font-bold flex items-center gap-1.5">
                <Calendar size={14} className="text-vert-projecteur shrink-0" />
                {formatDateTime(match.startAt)}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-craie/40 uppercase block">Fin estimée</span>
              <span className="text-craie font-bold flex items-center gap-1.5">
                <Calendar size={14} className="text-craie/50 shrink-0" />
                {formatDateTime(endAtIso)}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-craie/40 uppercase block">Durée</span>
              <span className="text-craie font-bold flex items-center gap-1.5">
                <Clock size={14} className="text-vert-projecteur shrink-0" />
                {match.durationMinutes} minutes
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-craie/40 uppercase block">Organisateur</span>
              <span className="text-craie font-bold flex items-center gap-1.5">
                <UserIcon size={14} className="text-vert-projecteur shrink-0" />
                {match.creatorName || "Joueur"}
              </span>
            </div>
          </div>

          {/* Terrain & Réservation */}
          <div className="border-t border-craie/10 pt-5 space-y-3">
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-craie/50 flex items-center gap-2">
              <SoccerBall size={16} className="text-vert-projecteur" />
              Terrain & Réservation
            </h2>

            {match.booking ? (
              <div className="rounded-2xl border border-craie/10 bg-nuit-pelouse/70 overflow-hidden">
                <div className="flex flex-col sm:flex-row">
                  {match.booking.fieldPhotoUrl && (
                    <div className="sm:w-48 h-40 sm:h-auto shrink-0 border-b sm:border-b-0 sm:border-r border-craie/10">
                      <FieldPhoto
                        photoUrl={match.booking.fieldPhotoUrl}
                        alt={match.booking.fieldName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-black text-xl uppercase text-craie">
                            {match.booking.fieldName}
                          </span>
                          {bookingStatusInfo && (
                            <Badge variant={bookingStatusInfo.variant}>
                              {bookingStatusInfo.label}
                            </Badge>
                          )}
                        </div>
                        {(match.booking.fieldAddress || match.booking.fieldCity) && (
                          <p className="font-mono text-xs text-craie/60 flex items-center gap-1.5">
                            <MapPin size={14} className="text-vert-projecteur shrink-0" />
                            {[match.booking.fieldAddress, match.booking.fieldCity].filter(Boolean).join(", ")}
                          </p>
                        )}
                      </div>

                      {match.booking.fieldId && (
                        <Link
                          href={`/terrains/${match.booking.fieldId}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-craie/15 bg-encre hover:border-vert-projecteur/50 font-mono text-xs font-bold uppercase text-craie transition-colors shrink-0"
                        >
                          <span>Voir le terrain</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                      {match.booking.fieldType && (
                        <span className="px-2.5 py-1 rounded-full bg-vert-projecteur/10 text-vert-projecteur border border-vert-projecteur/25 font-bold">
                          {formatFieldType(match.booking.fieldType)}
                        </span>
                      )}
                      {match.booking.surfaceType && (
                        <span className="px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                          {formatSurface(match.booking.surfaceType)}
                        </span>
                      )}
                      {match.booking.fieldCapacity != null && (
                        <span className="px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                          Capacité : {match.booking.fieldCapacity} joueurs
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                        {match.booking.indoor ? "Intérieur" : "Extérieur"}
                      </span>
                      {match.booking.hasLights && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                          <Lightning size={12} className="text-vert-projecteur" /> Éclairage
                        </span>
                      )}
                      {match.booking.hasLockerRoom && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                          <Lockers size={12} className="text-vert-projecteur" /> Vestiaires
                        </span>
                      )}
                      {match.booking.hasParking && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-craie/5 text-craie/75 border border-craie/10">
                          <Car size={12} className="text-vert-projecteur" /> Parking
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-craie/10 font-mono text-xs">
                      <div>
                        <span className="text-craie/40 uppercase block">Montant total</span>
                        <span className="font-bold text-vert-projecteur">
                          {money(match.booking.totalAmount, match.booking.currency)}
                        </span>
                      </div>
                      {match.booking.fieldOwnerName && (
                        <div>
                          <span className="text-craie/40 uppercase block">Gérant</span>
                          <span className="text-craie">{match.booking.fieldOwnerName}</span>
                        </div>
                      )}
                      {match.booking.fieldPhone && (
                        <div>
                          <span className="text-craie/40 uppercase block">Contact terrain</span>
                          <span className="text-craie flex items-center gap-1">
                            <Phone size={12} className="text-vert-projecteur" />
                            {match.booking.fieldPhone}
                          </span>
                        </div>
                      )}
                    </div>

                    {match.booking.notes && (
                      <div className="rounded-xl bg-encre/60 border border-craie/5 px-3 py-2 font-mono text-xs text-craie/70 flex items-start gap-2">
                        <Note size={14} className="text-vert-projecteur shrink-0 mt-0.5" />
                        <span>{match.booking.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-craie/15 bg-nuit-pelouse/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="font-mono text-xs text-craie/50">
                  Aucun terrain réservé pour ce match pour le moment.
                </p>
                {isPlanned && isCreator && (
                  <Link
                    href={`/reserver?matchId=${match.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-vert-projecteur text-encre font-mono text-xs font-black uppercase tracking-wider shadow-md shadow-vert-projecteur/20 hover:bg-vert-projecteur/90 transition-all shrink-0 self-start sm:self-center"
                  >
                    <Ticket size={15} weight="bold" />
                    <span>Réserver un terrain</span>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Composition des équipes */}
          <div className="border-t border-craie/10 pt-5 space-y-3">
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-craie/50 flex items-center gap-2">
              <Users size={16} className="text-vert-projecteur" />
              Composition des équipes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TeamRosterCard
                title={match.homeTeamName}
                teamLabel="Équipe à domicile"
                logoUrl={match.homeTeamLogoUrl}
                maxMembers={match.homeTeamMaxMembers}
                members={match.homeTeamMembers}
              />
              <TeamRosterCard
                title={match.awayTeamName}
                teamLabel="Équipe adverse"
                logoUrl={match.awayTeamLogoUrl}
                maxMembers={match.awayTeamMaxMembers}
                members={match.awayTeamMembers}
              />
            </div>
          </div>

          {/* Actions */}
          {isPlanned && (isCreator || isAdmin) && (
            <div className="border-t border-craie/10 pt-4 flex flex-wrap items-center justify-between gap-3">
              {isCreator && !match.booking && (
                <Link
                  href={`/reserver?matchId=${match.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-vert-projecteur text-encre font-mono text-xs font-black uppercase tracking-wider shadow-lg shadow-vert-projecteur/20 hover:bg-vert-projecteur/90 transition-all"
                >
                  <Ticket size={16} weight="bold" />
                  <span>Réserver un terrain</span>
                </Link>
              )}
              <Button
                variant="ghost"
                onClick={() => cancelMut.mutate()}
                loading={cancelMut.isPending}
                className="text-orange-sifflet hover:bg-orange-sifflet/10 ml-auto"
              >
                Annuler le match
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MatchDetailPage({ params }: Props) {
  const { id } = use(params);
  return (
    <ProtectedRoute>
      <MatchDetailContent id={id} />
    </ProtectedRoute>
  );
}
