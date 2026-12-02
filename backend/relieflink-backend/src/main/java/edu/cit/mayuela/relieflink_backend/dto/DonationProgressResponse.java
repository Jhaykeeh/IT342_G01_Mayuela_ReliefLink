package edu.cit.mayuela.relieflink_backend.dto;

public record DonationProgressResponse(
        int totalResourceItems,
        int totalQuantityNeeded,
        int totalQuantityFulfilled,
        double progressPercentage,
        String summary
) {}
