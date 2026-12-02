package edu.cit.mayuela.relieflink_backend.service;

import edu.cit.mayuela.relieflink_backend.dto.AidRequestCreateRequest;
import edu.cit.mayuela.relieflink_backend.dto.AidRequestResponse;
import edu.cit.mayuela.relieflink_backend.dto.RequestResourceRequest;
import edu.cit.mayuela.relieflink_backend.dto.RequestResourceResponse;
import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import edu.cit.mayuela.relieflink_backend.model.RequestResource;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.model.User;
import edu.cit.mayuela.relieflink_backend.repository.AidRequestRepository;
import edu.cit.mayuela.relieflink_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Year;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AidRequestService {
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AidRequestRepository aidRequestRepository;
    private final UserRepository userRepository;

    @Transactional
    public AidRequestResponse create(String email, AidRequestCreateRequest req) {
        User requester = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        AidRequest request = AidRequest.builder()
                .requester(requester)
                .referenceNumber(generateReferenceNumber())
                .title(req.title().trim())
                .description(req.description().trim())
                .location(req.location().trim())
                .latitude(req.latitude())
                .longitude(req.longitude())
                .urgencyLevel(req.urgencyLevel())
                .status(RequestStatus.PENDING_VERIFICATION)
                .attachmentUrl(normalize(req.attachmentUrl()))
                .build();

        for (RequestResourceRequest item : req.resources()) {
            request.getResources().add(RequestResource.builder()
                    .aidRequest(request)
                    .resourceName(item.resourceName().trim())
                    .quantityNeeded(item.quantityNeeded())
                    .unit(item.unit().trim())
                    .build());
        }

        return toResponse(aidRequestRepository.save(request));
    }

    @Transactional(readOnly = true)
    public List<AidRequestResponse> getMyRequests(String email) {
        User requester = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return aidRequestRepository.findByRequesterIdOrderByCreatedAtDesc(requester.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private String generateReferenceNumber() {
        int year = Year.now().getValue();
        for (int attempt = 0; attempt < 10; attempt++) {
            String reference = String.format(Locale.ROOT, "RL-%d-%06d", year, RANDOM.nextInt(1_000_000));
            if (!aidRequestRepository.existsByReferenceNumber(reference)) {
                return reference;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to generate a unique reference number");
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private AidRequestResponse toResponse(AidRequest request) {
        List<RequestResourceResponse> resources = request.getResources().stream()
                .map(item -> new RequestResourceResponse(
                        item.getId(), item.getResourceName(), item.getQuantityNeeded(), item.getUnit()))
                .toList();
        return new AidRequestResponse(
                request.getId(),
                request.getReferenceNumber(),
                request.getTitle(),
                request.getDescription(),
                request.getLocation(),
                request.getLatitude(),
                request.getLongitude(),
                request.getUrgencyLevel(),
                request.getStatus(),
                request.getAttachmentUrl(),
                request.getRejectionRemarks(),
                request.getCreatedAt(),
                resources);
    }
}
