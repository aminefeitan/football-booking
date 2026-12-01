package com.sports.footballbooking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateTeamRequest(
        @NotBlank @Size(min = 2, max = 100) String name,
        String description,
        @NotNull(message = "Le nombre de joueurs maximum est requis")
        @Min(value = 1, message = "Une équipe doit compter au moins 1 joueur")
        @Max(value = 11, message = "Une équipe ne peut pas dépasser 11 joueurs")
        Integer maxMembers
) {}
