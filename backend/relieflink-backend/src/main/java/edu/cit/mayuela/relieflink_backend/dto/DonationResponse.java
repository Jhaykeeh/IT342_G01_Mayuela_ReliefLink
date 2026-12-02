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
        Long donorId,
        String donorName,
        DonationType donationType,
        BigDecimal amount,
        DonationStatus status,
        String deliveryNotes,
        LocalDateTime createdAt,
        List<InKindDonationItemResponse> items
) {}
