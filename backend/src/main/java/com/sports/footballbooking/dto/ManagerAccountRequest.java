package com.sports.footballbooking.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ManagerAccountRequest(
        @NotBlank(message = "L'adresse email est requise")
        @Email(message = "Adresse email invalide")
        @Size(max = 255)
        String email,

        @Size(max = 100)
        String fullName,

        @Size(max = 30)
        String phone,

        @Size(max = 150)
        String complexName,

        @Size(max = 500)
        String message
) {
}
