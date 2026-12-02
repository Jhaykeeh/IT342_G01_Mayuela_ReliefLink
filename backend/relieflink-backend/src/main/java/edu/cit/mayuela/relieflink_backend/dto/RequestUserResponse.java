package edu.cit.mayuela.relieflink_backend.dto;

public record RequestUserResponse(
        Long id,
        String fullName,
        String email,
        String contactNumber
) {}
