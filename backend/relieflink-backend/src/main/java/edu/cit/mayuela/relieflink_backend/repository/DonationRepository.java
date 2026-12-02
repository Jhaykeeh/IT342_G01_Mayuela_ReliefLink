package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.Donation;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface DonationRepository extends JpaRepository<Donation, Long> {
    @EntityGraph(attributePaths = "items")
    List<Donation> findByAidRequestIdAndDonationTypeAndStatusIn(
            Long requestId, DonationType donationType, Collection<DonationStatus> statuses);
}
