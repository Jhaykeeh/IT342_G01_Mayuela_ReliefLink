package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record DonationResponse(
        Long id,
        Long requestId,
        String requestReferenceNumber,
        String requestTitle,
        String requestLocation,
        Long donorId,
        String donorName,
        String donorEmail,
        DonationType donationType,
        BigDecimal amount,
        DonationStatus status,
        String deliveryNotes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<InKindDonationItemResponse> items
) {}
