package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record VerifyAidRequestRequest(
        @NotNull(message = "Verification decision is required")
        RequestStatus status,

        @Size(max = 1000, message = "Remarks must be at most 1000 characters")
        String remarks
) {}
