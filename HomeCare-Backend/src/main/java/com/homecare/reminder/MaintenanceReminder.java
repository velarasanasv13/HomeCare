package com.homecare.reminder;

import com.homecare.servicecatalog.HomeService;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_reminders")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MaintenanceReminder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_id")
    private HomeService service;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(name = "interval_months", nullable = false)
    private int intervalMonths;

    @Column(name = "next_due_date", nullable = false)
    private LocalDate nextDueDate;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Builder.Default
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
