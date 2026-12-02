package edu.cit.mayuela.relieflink_backend.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record InKindDonationRequest(
        @NotNull(message = "Aid request is required")
        @JsonAlias("aidRequestId")
        Long requestId,

        @NotEmpty(message = "At least one in-kind item is required")
        @Valid
        List<InKindDonationItemRequest> items,

        @JsonAlias({"dropoffNotes", "notes"})
        @Size(max = 1000, message = "Delivery notes must be at most 1000 characters")
        String deliveryNotes
) {}
