package edu.cit.mayuela.relieflink_backend.dto;

public record RequestResourceResponse(
        Long id,
        String resourceName,
        Integer quantityNeeded,
        String unit
) {}
