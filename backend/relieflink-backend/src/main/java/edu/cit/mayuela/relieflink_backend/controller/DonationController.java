package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.DonationResponse;
import edu.cit.mayuela.relieflink_backend.dto.InKindDonationRequest;
import edu.cit.mayuela.relieflink_backend.service.DonationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
}
