package com.homecare.reminder;

import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import com.homecare.security.UserPrincipal;
import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reminders")
@RequiredArgsConstructor
public class ReminderController {

    private final MaintenanceReminderRepository reminderRepository;
    private final UserRepository userRepository;
    private final HomeServiceRepository serviceRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<MaintenanceReminder>>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                reminderRepository.findByCustomerIdAndActiveTrueOrderByNextDueDateAsc(principal.getId())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MaintenanceReminder>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReminderRequest req) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        HomeService svc = req.getServiceId() != null
                ? serviceRepository.findById(req.getServiceId()).orElse(null) : null;

        MaintenanceReminder saved = reminderRepository.save(MaintenanceReminder.builder()
                .customer(user)
                .service(svc)
                .title(req.getTitle())
                .intervalMonths(req.getIntervalMonths())
                .nextDueDate(req.getNextDueDate() != null ? req.getNextDueDate() : LocalDate.now().plusMonths(req.getIntervalMonths()))
                .active(true)
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Reminder created", saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        MaintenanceReminder r = reminderRepository.findById(id)
                .orElseThrow(() -> new ApiException("Reminder not found", HttpStatus.NOT_FOUND));
        if (!r.getCustomer().getId().equals(principal.getId())) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }
        r.setActive(false);
        reminderRepository.save(r);
        return ResponseEntity.ok(ApiResponse.ok("Reminder removed", null));
    }

    @Data
    public static class CreateReminderRequest {
        @NotBlank private String title;
        private Long serviceId;
        @Min(1) private int intervalMonths = 6;
        private LocalDate nextDueDate;
    }
}
