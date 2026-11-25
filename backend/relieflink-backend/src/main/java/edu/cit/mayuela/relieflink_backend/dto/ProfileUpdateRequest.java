package edu.cit.mayuela.relieflink_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "Full name is required") @Size(max = 100, message = "Full name must be at most 100 characters") String fullName,
        @Pattern(regexp = "^$|^[0-9+\\-\\s]{7,20}$", message = "Invalid contact number") String contactNumber
) {}
