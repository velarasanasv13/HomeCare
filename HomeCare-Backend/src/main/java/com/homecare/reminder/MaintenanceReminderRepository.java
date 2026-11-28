package com.homecare.reminder;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface MaintenanceReminderRepository extends JpaRepository<MaintenanceReminder, Long> {
    List<MaintenanceReminder> findByCustomerIdAndActiveTrueOrderByNextDueDateAsc(Long customerId);
    List<MaintenanceReminder> findByNextDueDateAndActiveTrue(LocalDate date);
}
