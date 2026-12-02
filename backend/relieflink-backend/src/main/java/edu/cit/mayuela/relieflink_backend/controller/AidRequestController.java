package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.AidRequestCreateRequest;
import edu.cit.mayuela.relieflink_backend.dto.AidRequestResponse;
import edu.cit.mayuela.relieflink_backend.service.AidRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
public class AidRequestController {
    private final AidRequestService aidRequestService;

    @PostMapping
    @PreAuthorize("hasAnyRole('REQUESTER', 'ADMIN')")
    public ResponseEntity<AidRequestResponse> create(Authentication auth,
                                                     @Valid @RequestBody AidRequestCreateRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aidRequestService.create(auth.getName(), req));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('REQUESTER')")
    public List<AidRequestResponse> myRequests(Authentication auth) {
        return aidRequestService.getMyRequests(auth.getName());
    }
}
