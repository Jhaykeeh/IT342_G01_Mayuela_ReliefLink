package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.AdminAidRequestResponse;
import edu.cit.mayuela.relieflink_backend.dto.UpdateRequestStatusRequest;
import edu.cit.mayuela.relieflink_backend.dto.VerifyAidRequestRequest;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.service.AidRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/requests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminRequestController {
    private final AidRequestService aidRequestService;

    @GetMapping
    public List<AdminAidRequestResponse> list(@RequestParam(required = false) RequestStatus status) {
        return aidRequestService.getAdminRequests(status);
    }

    @PatchMapping("/{id}/verify")
    public AdminAidRequestResponse verify(Authentication auth,
                                          @PathVariable Long id,
                                          @Valid @RequestBody VerifyAidRequestRequest req) {
        return aidRequestService.verify(id, auth.getName(), req);
    }

    @PatchMapping("/{id}/status")
    public AdminAidRequestResponse updateStatus(Authentication auth,
                                                @PathVariable Long id,
                                                @Valid @RequestBody UpdateRequestStatusRequest req) {
        return aidRequestService.updateStatus(id, auth.getName(), req);
    }
}
