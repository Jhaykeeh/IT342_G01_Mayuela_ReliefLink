package edu.cit.mayuela.relieflink_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RequestResourceRequest(
        @NotBlank(message = "Resource name is required")
        @Size(max = 150, message = "Resource name must be at most 150 characters")
        String resourceName,

        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be greater than zero")
        @Max(value = 1000000, message = "Quantity is too large")
        Integer quantityNeeded,

        @NotBlank(message = "Unit is required")
        @Size(max = 50, message = "Unit must be at most 50 characters")
        String unit
) {}
