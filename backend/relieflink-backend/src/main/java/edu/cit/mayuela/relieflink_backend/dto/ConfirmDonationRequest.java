package edu.cit.mayuela.relieflink_backend.dto;

import edu.cit.mayuela.relieflink_backend.model.DonationStatus;

public record ConfirmDonationRequest(DonationStatus status) {}
