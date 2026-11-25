package edu.cit.mayuela.relieflink_backend.controller;

import edu.cit.mayuela.relieflink_backend.dto.ChangePasswordRequest;
import edu.cit.mayuela.relieflink_backend.dto.ProfileUpdateRequest;
import edu.cit.mayuela.relieflink_backend.dto.UserResponse;
import edu.cit.mayuela.relieflink_backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final AuthService authService;

    @GetMapping("/me")
    public UserResponse me(Authentication auth) {
        return authService.getByEmail(auth.getName());
    }

    @PutMapping("/me")
    public UserResponse updateMe(Authentication auth, @Valid @RequestBody ProfileUpdateRequest req) {
        return authService.updateProfile(auth.getName(), req);
    }

    @PutMapping("/me/password")
    public Map<String, String> changePassword(Authentication auth,
                                              @RequestHeader("Authorization") String header,
                                              @Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(auth.getName(), header.substring(7), req);
        return Map.of("message", "Password changed successfully. Please log in again.");
    }
}
