package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.DonorAidRequestResponse;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.service.AidRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/donor/requests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DONOR')")
public class DonorRequestController {
    private final AidRequestService aidRequestService;

    @GetMapping
    public List<DonorAidRequestResponse> browse(@RequestParam(required = false) RequestStatus status) {
        return aidRequestService.getDonorRequests(status);
    }
}
