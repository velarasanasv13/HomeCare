package com.homecare.complaint;

import com.homecare.booking.Booking;
import com.homecare.common.BaseEntity;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "complaints")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Complaint extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 150)
    private String subject;

    @Column(nullable = false, length = 1500)
    private String description;

    @Builder.Default
    @Column(nullable = false, length = 25)
    private String status = "OPEN"; // OPEN, IN_REVIEW, RESOLVED

    @Column(name = "admin_response", length = 1000)
    private String adminResponse;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;
}
