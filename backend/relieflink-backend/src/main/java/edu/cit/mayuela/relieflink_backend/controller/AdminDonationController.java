package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.ConfirmDonationRequest;
import edu.cit.mayuela.relieflink_backend.dto.DonationResponse;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import edu.cit.mayuela.relieflink_backend.service.DonationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/donations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminDonationController {
    private final DonationService donationService;

    @GetMapping
    public Page<DonationResponse> donations(
            @RequestParam(required = false) DonationStatus status,
            @RequestParam(required = false) DonationType donationType,
            @RequestParam(required = false) DonationType type,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return donationService.getAdminDonations(status, donationType == null ? type : donationType, pageable);
    }

    @PatchMapping("/{donationId}/confirm")
    public DonationResponse confirmDonation(
            @PathVariable Long donationId,
            @RequestBody(required = false) ConfirmDonationRequest req) {
        return donationService.confirmDonation(donationId, req == null ? null : req.status());
    }
}
