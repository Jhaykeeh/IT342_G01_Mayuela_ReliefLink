package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface AidRequestRepository extends JpaRepository<AidRequest, Long> {
    boolean existsByReferenceNumber(String referenceNumber);

    @EntityGraph(attributePaths = "resources")
    List<AidRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findByStatusOrderByCreatedAtDesc(RequestStatus status);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findByStatusInOrderByCreatedAtDesc(Collection<RequestStatus> statuses);
}
