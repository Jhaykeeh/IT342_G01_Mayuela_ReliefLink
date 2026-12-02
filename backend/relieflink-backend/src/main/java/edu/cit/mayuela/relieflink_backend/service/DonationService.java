package edu.cit.mayuela.relieflink_backend.service;

import edu.cit.mayuela.relieflink_backend.dto.DonationResponse;
import edu.cit.mayuela.relieflink_backend.dto.InKindDonationItemRequest;
import edu.cit.mayuela.relieflink_backend.dto.InKindDonationItemResponse;
import edu.cit.mayuela.relieflink_backend.dto.InKindDonationRequest;
import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import edu.cit.mayuela.relieflink_backend.model.Donation;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import edu.cit.mayuela.relieflink_backend.model.InKindDonationItem;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.model.User;
import edu.cit.mayuela.relieflink_backend.repository.AidRequestRepository;
import edu.cit.mayuela.relieflink_backend.repository.DonationRepository;
import edu.cit.mayuela.relieflink_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DonationService {
    private static final List<RequestStatus> VERIFIED_ACTIVE_STATUSES =
            List.of(RequestStatus.APPROVED, RequestStatus.IN_PROGRESS);

    private final DonationRepository donationRepository;
    private final AidRequestRepository aidRequestRepository;
    private final UserRepository userRepository;

    @Transactional
    public DonationResponse recordInKindDonation(String donorEmail, InKindDonationRequest req) {
        User donor = getUser(donorEmail);
        AidRequest request = aidRequestRepository.findById(req.requestId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aid request not found"));
        if (!VERIFIED_ACTIVE_STATUSES.contains(request.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only approved or in-progress aid requests can receive in-kind donations");
        }

        Donation donation = Donation.builder()
                .donor(donor)
                .aidRequest(request)
                .donationType(DonationType.IN_KIND)
                .amount(BigDecimal.ZERO)
                .status(DonationStatus.RECORDED)
                .deliveryNotes(normalize(req.deliveryNotes()))
                .build();

        for (InKindDonationItemRequest item : req.items()) {
            donation.getItems().add(InKindDonationItem.builder()
                    .donation(donation)
                    .itemName(item.itemName().trim())
                    .quantity(item.quantity())
                    .unit(item.unit().trim())
                    .build());
        }

        return toResponse(donationRepository.save(donation));
    }

    @Transactional
    public DonationResponse confirmDonation(Long donationId, DonationStatus status) {
        DonationStatus target = status == null ? DonationStatus.CONFIRMED : status;
        if (target != DonationStatus.CONFIRMED && target != DonationStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Donation status must be CONFIRMED or CANCELLED");
        }

        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
        if (donation.getDonationType() != DonationType.IN_KIND) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only in-kind donations can be confirmed through this endpoint");
        }
        if (donation.getStatus() != DonationStatus.RECORDED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only recorded donations can be confirmed or cancelled");
        }

        donation.setStatus(target);
        return toResponse(donationRepository.save(donation));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private DonationResponse toResponse(Donation donation) {
        List<InKindDonationItemResponse> items = donation.getItems().stream()
                .map(item -> new InKindDonationItemResponse(
                        item.getId(), item.getItemName(), item.getQuantity(), item.getUnit()))
                .toList();

        return new DonationResponse(
                donation.getId(),
                donation.getAidRequest().getId(),
                donation.getAidRequest().getReferenceNumber(),
                donation.getAidRequest().getTitle(),
                donation.getDonor().getId(),
                donation.getDonor().getFullName(),
                donation.getDonationType(),
                donation.getAmount(),
                donation.getStatus(),
                donation.getDeliveryNotes(),
                donation.getCreatedAt(),
                items);
    }
}
