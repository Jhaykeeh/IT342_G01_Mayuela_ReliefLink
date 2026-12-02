package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.model.UrgencyLevel;

import java.time.LocalDateTime;
import java.util.List;

public record AdminAidRequestResponse(
        Long id,
        String referenceNumber,
        String title,
        String description,
        String location,
        Double latitude,
        Double longitude,
        UrgencyLevel urgencyLevel,
        RequestStatus status,
        String attachmentUrl,
        String rejectionRemarks,
        LocalDateTime createdAt,
        RequestUserResponse requester,
        RequestUserResponse verifiedBy,
        List<RequestResourceResponse> resources,
        List<RequestStatusHistoryResponse> statusHistory
) {}
