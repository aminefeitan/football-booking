package com.sports.footballbooking.dto;

import com.sports.footballbooking.entity.Booking;
import com.sports.footballbooking.entity.Field;
import com.sports.footballbooking.entity.Match;
import com.sports.footballbooking.entity.TeamMember;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record MatchResponse(
        UUID id,
        UUID creatorId,
        String creatorName,
        UUID homeTeamId,
        String homeTeamName,
        String homeTeamLogoUrl,
        int homeTeamMaxMembers,
        UUID awayTeamId,
        String awayTeamName,
        String awayTeamLogoUrl,
        int awayTeamMaxMembers,
        OffsetDateTime startAt,
        int durationMinutes,
        Match.MatchStatus status,
        OffsetDateTime createdAt,
        BookingSummary booking,
        List<PlayerSummary> homeTeamMembers,
        List<PlayerSummary> awayTeamMembers
) {
    public record BookingSummary(
            UUID id,
            Booking.BookingStatus status,
            UUID fieldId,
            String fieldName,
            String fieldAddress,
            String fieldCity,
            String fieldType,
            String surfaceType,
            Integer fieldCapacity,
            String fieldPhone,
            String fieldOwnerName,
            boolean indoor,
            boolean hasLights,
            boolean hasLockerRoom,
            boolean hasParking,
            String fieldPhotoUrl,
            BigDecimal totalAmount,
            String currency,
            String notes,
            OffsetDateTime createdAt
    ) {
        public static BookingSummary from(Booking booking) {
            if (booking == null) return null;
            Field field = booking.getField();
            String fieldPhotoUrl = field != null && field.getPhotoFilename() != null && !field.getPhotoFilename().isBlank()
                    ? "/api/v1/fields/" + field.getId() + "/photo"
                    : null;
            String fieldOwnerName = field != null && field.getOwner() != null
                    ? field.getOwner().getFirstName() + " " + field.getOwner().getLastName()
                    : null;

            return new BookingSummary(
                    booking.getId(),
                    booking.getStatus(),
                    field != null ? field.getId() : null,
                    field != null ? field.getName() : null,
                    field != null ? field.getAddress() : null,
                    field != null ? field.getCity() : null,
                    field != null ? field.getFieldType() : null,
                    field != null ? field.getSurfaceType() : null,
                    field != null ? field.getCapacity() : null,
                    field != null ? field.getPhone() : null,
                    fieldOwnerName,
                    field != null && field.isIndoor(),
                    field != null && field.isHasLights(),
                    field != null && field.isHasLockerRoom(),
                    field != null && field.isHasParking(),
                    fieldPhotoUrl,
                    booking.getTotalAmount(),
                    booking.getCurrency(),
                    booking.getNotes(),
                    booking.getCreatedAt()
            );
        }
    }

    public record PlayerSummary(
            UUID userId,
            String firstName,
            String lastName,
            TeamMember.TeamRole role
    ) {
        public static PlayerSummary from(TeamMember tm) {
            if (tm == null || tm.getUser() == null) return null;
            return new PlayerSummary(
                    tm.getUser().getId(),
                    tm.getUser().getFirstName(),
                    tm.getUser().getLastName(),
                    tm.getRole()
            );
        }
    }

    public static MatchResponse from(Match match) {
        return from(match, null, List.of(), List.of());
    }

    public static MatchResponse from(
            Match match,
            Booking activeBooking,
            List<PlayerSummary> homeTeamMembers,
            List<PlayerSummary> awayTeamMembers
    ) {
        if (match == null) return null;
        Match.MatchStatus effectiveStatus = match.getStatus();
        if (effectiveStatus == Match.MatchStatus.PLANNED && match.getStartAt() != null) {
            OffsetDateTime endAt = match.getStartAt().plusMinutes(match.getDurationMinutes());
            if (endAt.isBefore(OffsetDateTime.now())) {
                effectiveStatus = Match.MatchStatus.FINISHED;
            }
        }

        String creatorName = match.getCreator() != null
                ? match.getCreator().getFirstName() + " " + match.getCreator().getLastName()
                : null;
        String homeTeamName = match.getHomeTeam() != null ? match.getHomeTeam().getName() : null;
        String homeTeamLogoUrl = match.getHomeTeam() != null
                && match.getHomeTeam().getLogoFilename() != null
                && !match.getHomeTeam().getLogoFilename().isBlank()
                ? "/api/v1/teams/" + match.getHomeTeam().getId() + "/logo"
                : null;
        int homeTeamMaxMembers = match.getHomeTeam() != null ? match.getHomeTeam().getMaxMembers() : 11;

        String awayTeamName = match.getAwayTeam() != null ? match.getAwayTeam().getName() : null;
        String awayTeamLogoUrl = match.getAwayTeam() != null
                && match.getAwayTeam().getLogoFilename() != null
                && !match.getAwayTeam().getLogoFilename().isBlank()
                ? "/api/v1/teams/" + match.getAwayTeam().getId() + "/logo"
                : null;
        int awayTeamMaxMembers = match.getAwayTeam() != null ? match.getAwayTeam().getMaxMembers() : 11;

        return new MatchResponse(
                match.getId(),
                match.getCreator() != null ? match.getCreator().getId() : null,
                creatorName,
                match.getHomeTeam() != null ? match.getHomeTeam().getId() : null,
                homeTeamName,
                homeTeamLogoUrl,
                homeTeamMaxMembers,
                match.getAwayTeam() != null ? match.getAwayTeam().getId() : null,
                awayTeamName,
                awayTeamLogoUrl,
                awayTeamMaxMembers,
                match.getStartAt(),
                match.getDurationMinutes(),
                effectiveStatus,
                match.getCreatedAt(),
                BookingSummary.from(activeBooking),
                homeTeamMembers != null ? homeTeamMembers : List.of(),
                awayTeamMembers != null ? awayTeamMembers : List.of()
        );
    }
}
