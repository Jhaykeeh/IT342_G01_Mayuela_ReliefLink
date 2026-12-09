package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.DonationResponse;
import edu.cit.mayuela.relieflink_backend.dto.InKindDonationRequest;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import edu.cit.mayuela.relieflink_backend.service.DonationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/donations")
@RequiredArgsConstructor
public class DonationController {
    private final DonationService donationService;

    @PostMapping("/in-kind")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<DonationResponse> recordInKindDonation(
            Authentication auth, @Valid @RequestBody InKindDonationRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(donationService.recordInKindDonation(auth.getName(), req));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('DONOR')")
    public Page<DonationResponse> myDonations(
            Authentication auth,
            @RequestParam(required = false) DonationStatus status,
            @RequestParam(required = false) DonationType donationType,
            @RequestParam(required = false) DonationType type,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return donationService.getMyDonations(auth.getName(), status,
                donationType == null ? type : donationType, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('DONOR')")
    public DonationResponse myDonation(Authentication auth, @PathVariable Long id) {
        return donationService.getMyDonation(auth.getName(), id);
    }
}
