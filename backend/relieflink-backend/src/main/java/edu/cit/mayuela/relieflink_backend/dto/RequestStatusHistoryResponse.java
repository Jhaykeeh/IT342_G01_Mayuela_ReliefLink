package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.RequestStatus;

import java.time.LocalDateTime;

public record RequestStatusHistoryResponse(
        Long id,
        RequestStatus previousStatus,
        RequestStatus newStatus,
        String remarks,
        LocalDateTime updatedAt,
        Long updatedById,
        String updatedByName
) {}
