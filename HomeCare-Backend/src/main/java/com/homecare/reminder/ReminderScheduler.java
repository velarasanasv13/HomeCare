package com.homecare.reminder;

import com.homecare.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
public class ReminderScheduler {

    private final MaintenanceReminderRepository reminderRepository;
    private final NotificationService notificationService;

    @Scheduled(cron = "0 0 9 * * *")
    @Transactional
    public void sendDueMaintenanceReminders() {
        LocalDate today = LocalDate.now();
        List<MaintenanceReminder> due = reminderRepository.findByNextDueDateAndActiveTrue(today);
        for (MaintenanceReminder r : due) {
            notificationService.notifyUser(
                    r.getCustomer(),
                    "Maintenance Reminder",
                    "It is time for: " + r.getTitle() + ". Book a HomeCare professional today!",
                    "REMINDER",
                    r.getService() != null ? r.getService().getId() : null
            );
            r.setNextDueDate(today.plusMonths(r.getIntervalMonths()));
            reminderRepository.save(r);
        }
    }
}
