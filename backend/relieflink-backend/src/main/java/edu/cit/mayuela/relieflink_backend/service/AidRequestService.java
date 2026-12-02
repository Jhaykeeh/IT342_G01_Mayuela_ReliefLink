package edu.cit.mayuela.relieflink_backend.service;

import edu.cit.mayuela.relieflink_backend.dto.*;
import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import edu.cit.mayuela.relieflink_backend.model.Donation;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import edu.cit.mayuela.relieflink_backend.model.InKindDonationItem;
import edu.cit.mayuela.relieflink_backend.model.RequestResource;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.model.RequestStatusHistory;
import edu.cit.mayuela.relieflink_backend.model.Role;
import edu.cit.mayuela.relieflink_backend.model.UrgencyLevel;
import edu.cit.mayuela.relieflink_backend.model.User;
import edu.cit.mayuela.relieflink_backend.repository.AidRequestRepository;
import edu.cit.mayuela.relieflink_backend.repository.DonationRepository;
import edu.cit.mayuela.relieflink_backend.repository.RequestStatusHistoryRepository;
import edu.cit.mayuela.relieflink_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Year;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AidRequestService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final List<RequestStatus> VERIFIED_ACTIVE_STATUSES =
            List.of(RequestStatus.APPROVED, RequestStatus.IN_PROGRESS);
    private static final List<DonationStatus> COUNTED_DONATION_STATUSES =
            List.of(DonationStatus.RECORDED, DonationStatus.CONFIRMED);

    private final AidRequestRepository aidRequestRepository;
    private final RequestStatusHistoryRepository requestStatusHistoryRepository;
    private final DonationRepository donationRepository;
    private final UserRepository userRepository;

    @Transactional
    public AidRequestResponse create(String email, AidRequestCreateRequest req) {
        User requester = getUser(email);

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
        User requester = getUser(email);
        return aidRequestRepository.findByRequesterIdOrderByCreatedAtDesc(requester.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminAidRequestResponse> getAdminRequests(RequestStatus status) {
        List<AidRequest> requests = status == null
                ? aidRequestRepository.findAllByOrderByCreatedAtDesc()
                : aidRequestRepository.findByStatusOrderByCreatedAtDesc(status);
        return requests.stream().map(this::toAdminResponse).toList();
    }

    @Transactional
    public AdminAidRequestResponse verify(Long id, String adminEmail, VerifyAidRequestRequest req) {
        if (req.status() != RequestStatus.APPROVED && req.status() != RequestStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification decision must be APPROVED or REJECTED");
        }
        AidRequest request = getRequest(id);
        if (request.getStatus() != RequestStatus.PENDING_VERIFICATION) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only requests pending verification can be verified");
        }
        String remarks = normalize(req.remarks());
        if (req.status() == RequestStatus.REJECTED && remarks == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Remarks are required when rejecting a request");
        }

        User admin = getUser(adminEmail);
        RequestStatus previous = request.getStatus();
        request.setStatus(req.status());
        request.setVerifiedBy(admin);
        request.setRejectionRemarks(req.status() == RequestStatus.REJECTED ? remarks : null);
        addHistory(request, admin, previous, req.status(), remarks);

        return toAdminResponse(aidRequestRepository.save(request));
    }

    @Transactional
    public AdminAidRequestResponse updateStatus(Long id, String adminEmail, UpdateRequestStatusRequest req) {
        if (req.status() != RequestStatus.IN_PROGRESS && req.status() != RequestStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New status must be IN_PROGRESS or COMPLETED");
        }
        AidRequest request = getRequest(id);
        RequestStatus previous = request.getStatus();
        boolean allowed = (previous == RequestStatus.APPROVED
                && (req.status() == RequestStatus.IN_PROGRESS || req.status() == RequestStatus.COMPLETED))
                || (previous == RequestStatus.IN_PROGRESS && req.status() == RequestStatus.COMPLETED);
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only approved requests can move to IN_PROGRESS or COMPLETED, and in-progress requests can be completed");
        }

        User admin = getUser(adminEmail);
        request.setStatus(req.status());
        addHistory(request, admin, previous, req.status(), normalize(req.remarks()));

        return toAdminResponse(aidRequestRepository.save(request));
    }

    @Transactional(readOnly = true)
    public List<DonorAidRequestResponse> getDonorRequests(RequestStatus status) {
        if (status != null && !VERIFIED_ACTIVE_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Donors can only browse APPROVED or IN_PROGRESS requests");
        }
        List<AidRequest> requests = status == null
                ? aidRequestRepository.findByStatusInOrderByCreatedAtDesc(VERIFIED_ACTIVE_STATUSES)
                : aidRequestRepository.findByStatusOrderByCreatedAtDesc(status);
        return requests.stream().map(this::toDonorResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<VerifiedAidRequestResponse> searchVerifiedRequests(String location, UrgencyLevel urgency,
                                                                   String resourceType) {
        return aidRequestRepository.searchVerified(VERIFIED_ACTIVE_STATUSES,
                        normalize(location), urgency, normalize(resourceType))
                .stream()
                .map(this::toVerifiedResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AidRequestDetailResponse getRequestDetail(String viewerEmail, Long id) {
        AidRequest request = getRequest(id);
        User viewer = getUser(viewerEmail);
        if (viewer.getRole() != Role.ADMIN && isHiddenFromBrowsing(request.getStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This request is not available for browsing");
        }
        return toDetailResponse(request);
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private AidRequest getRequest(Long id) {
        return aidRequestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aid request not found"));
    }

    private void addHistory(AidRequest request, User admin, RequestStatus previous, RequestStatus next, String remarks) {
        RequestStatusHistory history = RequestStatusHistory.builder()
                .aidRequest(request)
                .updatedBy(admin)
                .previousStatus(previous)
                .newStatus(next)
                .remarks(remarks)
                .build();
        request.getStatusHistory().add(requestStatusHistoryRepository.save(history));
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

    private List<RequestResourceResponse> toResourceResponses(AidRequest request) {
        return request.getResources().stream()
                .map(item -> new RequestResourceResponse(
                        item.getId(), item.getResourceName(), item.getQuantityNeeded(), item.getUnit()))
                .toList();
    }

    private AidRequestResponse toResponse(AidRequest request) {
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
                toResourceResponses(request));
    }

    private AdminAidRequestResponse toAdminResponse(AidRequest request) {
        List<RequestStatusHistoryResponse> history = request.getStatusHistory().stream()
                .sorted(Comparator.comparing(RequestStatusHistory::getUpdatedAt)
                        .thenComparing(RequestStatusHistory::getId))
                .map(item -> new RequestStatusHistoryResponse(
                        item.getId(),
                        item.getPreviousStatus(),
                        item.getNewStatus(),
                        item.getRemarks(),
                        item.getUpdatedAt(),
                        item.getUpdatedBy().getId(),
                        item.getUpdatedBy().getFullName()))
                .toList();

        return new AdminAidRequestResponse(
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
                toUserResponse(request.getRequester()),
                request.getVerifiedBy() == null ? null : toUserResponse(request.getVerifiedBy()),
                toResourceResponses(request),
                history);
    }

    private DonorAidRequestResponse toDonorResponse(AidRequest request) {
        return new DonorAidRequestResponse(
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
                request.getCreatedAt(),
                request.getRequester().getFullName(),
                toResourceResponses(request));
    }

    private VerifiedAidRequestResponse toVerifiedResponse(AidRequest request) {
        return new VerifiedAidRequestResponse(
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
                request.getCreatedAt(),
                toResourceResponses(request));
    }

    private AidRequestDetailResponse toDetailResponse(AidRequest request) {
        return new AidRequestDetailResponse(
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
                request.getCreatedAt(),
                request.getRequester().getFullName(),
                toResourceResponses(request),
                toDonationProgress(request));
    }

    private DonationProgressResponse toDonationProgress(AidRequest request) {
        int totalItems = request.getResources().size();
        int totalQuantity = request.getResources().stream()
                .mapToInt(RequestResource::getQuantityNeeded)
                .sum();
        List<Donation> donations = donationRepository
                .findByAidRequestIdAndDonationTypeAndStatusIn(
                        request.getId(), DonationType.IN_KIND, COUNTED_DONATION_STATUSES);
        int fulfilled = donations.stream()
                .flatMap(donation -> donation.getItems().stream())
                .mapToInt(InKindDonationItem::getQuantity)
                .sum();
        fulfilled = Math.min(fulfilled, totalQuantity);
        double percentage = totalQuantity == 0 ? 0.0 : Math.min(100.0, (fulfilled * 100.0) / totalQuantity);
        long confirmed = donations.stream()
                .filter(donation -> donation.getStatus() == DonationStatus.CONFIRMED)
                .count();
        String summary = donations.isEmpty()
                ? "No in-kind donations have been recorded for this request yet."
                : String.format("%d in-kind donation%s recorded; %d confirmed by an administrator.",
                        donations.size(), donations.size() == 1 ? "" : "s", confirmed);
        return new DonationProgressResponse(totalItems, totalQuantity, fulfilled, percentage, summary);
    }

    private boolean isHiddenFromBrowsing(RequestStatus status) {
        return status == RequestStatus.PENDING_VERIFICATION || status == RequestStatus.REJECTED;
    }

    private RequestUserResponse toUserResponse(User user) {
        return new RequestUserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getContactNumber());
    }
}
