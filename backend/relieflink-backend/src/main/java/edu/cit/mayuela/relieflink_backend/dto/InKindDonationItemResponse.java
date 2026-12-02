package edu.cit.mayuela.relieflink_backend.dto;

public record InKindDonationItemResponse(
        Long id,
        String itemName,
        Integer quantity,
        String unit
) {}
