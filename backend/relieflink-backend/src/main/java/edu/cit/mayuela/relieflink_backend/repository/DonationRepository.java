package edu.cit.mayuela.relieflink_backend.repository;

import edu.cit.mayuela.relieflink_backend.model.Donation;
import edu.cit.mayuela.relieflink_backend.model.DonationStatus;
import edu.cit.mayuela.relieflink_backend.model.DonationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface DonationRepository extends JpaRepository<Donation, Long> {
    @EntityGraph(attributePaths = "items")
    List<Donation> findByAidRequestIdAndDonationTypeAndStatusIn(
            Long requestId, DonationType donationType, Collection<DonationStatus> statuses);

    @EntityGraph(attributePaths = {"aidRequest", "donor"})
    @Query("""
            SELECT d FROM Donation d
            WHERE d.donor.id = :donorId
              AND (:status IS NULL OR d.status = :status)
              AND (:donationType IS NULL OR d.donationType = :donationType)
            """)
    Page<Donation> findDonorDonations(@Param("donorId") Long donorId,
                                      @Param("status") DonationStatus status,
                                      @Param("donationType") DonationType donationType,
                                      Pageable pageable);

    @EntityGraph(attributePaths = {"aidRequest", "aidRequest.requester", "donor", "items"})
    @Query(value = """
            SELECT d FROM Donation d
            WHERE (:status IS NULL OR d.status = :status)
              AND (:donationType IS NULL OR d.donationType = :donationType)
            """,
            countQuery = """
            SELECT COUNT(d) FROM Donation d
            WHERE (:status IS NULL OR d.status = :status)
              AND (:donationType IS NULL OR d.donationType = :donationType)
            """)
    Page<Donation> findAllForMonitoring(@Param("status") DonationStatus status,
                                        @Param("donationType") DonationType donationType,
                                        Pageable pageable);

    @EntityGraph(attributePaths = {"aidRequest", "donor", "items"})
    List<Donation> findByAidRequestIdInOrderByCreatedAtDesc(Collection<Long> requestIds);

    long countByDonationTypeAndStatus(DonationType donationType, DonationStatus status);

    long countByDonationTypeAndStatusIn(DonationType donationType, Collection<DonationStatus> statuses);

    @Query("""
            SELECT COALESCE(SUM(d.amount), 0) FROM Donation d
            WHERE d.donationType = :donationType
              AND d.status IN :statuses
            """)
    BigDecimal sumAmountByTypeAndStatusIn(@Param("donationType") DonationType donationType,
                                          @Param("statuses") Collection<DonationStatus> statuses);
}
