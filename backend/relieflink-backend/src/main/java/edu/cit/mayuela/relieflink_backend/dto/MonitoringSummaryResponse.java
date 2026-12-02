package edu.cit.mayuela.relieflink_backend.dto;

import java.math.BigDecimal;

public record MonitoringSummaryResponse(
        long totalAidRequests,
        long pendingAidRequests,
        long verifiedAidRequests,
        long fulfilledRequests,
        BigDecimal totalConfirmedMonetaryAmount,
        long confirmedMonetaryDonations,
        long recordedInKindPledges,
        long confirmedInKindPledges
) {}
