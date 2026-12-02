package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.InKindDonationItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InKindDonationItemRepository extends JpaRepository<InKindDonationItem, Long> {
    List<InKindDonationItem> findByDonationId(Long donationId);
}
