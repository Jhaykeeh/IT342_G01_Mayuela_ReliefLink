package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.AidRequest;
import edu.cit.mayuela.relieflink_backend.model.RequestStatus;
import edu.cit.mayuela.relieflink_backend.model.UrgencyLevel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface AidRequestRepository extends JpaRepository<AidRequest, Long> {
    boolean existsByReferenceNumber(String referenceNumber);

    long countByStatus(RequestStatus status);

    long countByStatusIn(Collection<RequestStatus> statuses);

    @EntityGraph(attributePaths = "resources")
    List<AidRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findByStatusOrderByCreatedAtDesc(RequestStatus status);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    Page<AidRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    Page<AidRequest> findByStatusOrderByCreatedAtDesc(RequestStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"requester", "verifiedBy"})
    List<AidRequest> findByStatusInOrderByCreatedAtDesc(Collection<RequestStatus> statuses);

    @Query(value = """
            SELECT DISTINCT a FROM AidRequest a
            WHERE a.status IN :statuses
              AND (:location IS NULL
                   OR LOWER(a.location) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%'))
                   OR LOWER(a.title) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%'))
                   OR LOWER(a.description) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%')))
              AND (:urgency IS NULL OR a.urgencyLevel = :urgency)
              AND (:resourceType IS NULL OR EXISTS (
                   SELECT 1 FROM RequestResource r
                   WHERE r.aidRequest = a
                     AND LOWER(r.resourceName) LIKE LOWER(CONCAT('%', CAST(:resourceType AS string), '%'))))
            """,
            countQuery = """
            SELECT COUNT(DISTINCT a) FROM AidRequest a
            WHERE a.status IN :statuses
              AND (:location IS NULL
                   OR LOWER(a.location) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%'))
                   OR LOWER(a.title) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%'))
                   OR LOWER(a.description) LIKE LOWER(CONCAT('%', CAST(:location AS string), '%')))
              AND (:urgency IS NULL OR a.urgencyLevel = :urgency)
              AND (:resourceType IS NULL OR EXISTS (
                   SELECT 1 FROM RequestResource r
                   WHERE r.aidRequest = a
                     AND LOWER(r.resourceName) LIKE LOWER(CONCAT('%', CAST(:resourceType AS string), '%'))))
            """)
    Page<AidRequest> searchVerified(@Param("statuses") Collection<RequestStatus> statuses,
                                    @Param("location") String location,
                                    @Param("urgency") UrgencyLevel urgency,
                                    @Param("resourceType") String resourceType,
                                    Pageable pageable);
}
