package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.ConfirmDonationRequest;
import edu.cit.mayuela.relieflink_backend.dto.DonationResponse;
import edu.cit.mayuela.relieflink_backend.service.DonationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/donations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminDonationController {
    private final DonationService donationService;

    @PatchMapping("/{donationId}/confirm")
    public DonationResponse confirmDonation(
            @PathVariable Long donationId,
            @RequestBody(required = false) ConfirmDonationRequest req) {
        return donationService.confirmDonation(donationId, req == null ? null : req.status());
    }
}
