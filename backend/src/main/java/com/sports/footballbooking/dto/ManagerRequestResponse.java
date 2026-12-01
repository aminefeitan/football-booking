package com.sports.footballbooking.dto;

public record ManagerRequestResponse(
        String message,
        boolean emailSent,
        String adminEmail
) {
}
