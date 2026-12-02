package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AidRequestRepository extends JpaRepository<AidRequest, Long> {
    boolean existsByReferenceNumber(String referenceNumber);

    @EntityGraph(attributePaths = "resources")
    List<AidRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);
}
