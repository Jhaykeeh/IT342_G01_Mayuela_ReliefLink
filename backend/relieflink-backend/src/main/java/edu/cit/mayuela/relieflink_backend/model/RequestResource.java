package edu.cit.mayuela.relieflink_backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "request_resource")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RequestResource {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "resource_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private AidRequest aidRequest;

    @Column(name = "resource_name", nullable = false, length = 150)
    private String resourceName;

    @Column(name = "quantity_needed", nullable = false)
    private Integer quantityNeeded;

    @Column(nullable = false, length = 50)
    private String unit;
}
