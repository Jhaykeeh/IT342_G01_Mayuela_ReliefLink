package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import jakarta.validation.constraints.NotNull;

public record ConfirmDonationRequest(
        @NotNull(message = "Status is required")
        DonationStatus status
) {}
