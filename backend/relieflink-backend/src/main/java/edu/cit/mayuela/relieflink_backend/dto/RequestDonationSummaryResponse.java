package edu.cit.mayuela.relieflink_backend.dto;

import java.math.BigDecimal;

public record RequestDonationSummaryResponse(
        int totalQuantityNeeded,
        int recordedQuantity,
        int confirmedQuantity,
        long recordedDonationCount,
        long confirmedDonationCount,
        BigDecimal recordedMonetaryAmount,
        BigDecimal confirmedMonetaryAmount,
        double confirmedPercentage,
        String summary
) {}
