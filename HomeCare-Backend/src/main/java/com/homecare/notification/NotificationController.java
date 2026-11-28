package com.homecare.notification;

import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import com.homecare.security.UserPrincipal;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final DeviceTokenRepository deviceTokenRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<NotificationDto>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<NotificationDto> data = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(principal.getId(), PageRequest.of(page, size))
                .map(NotificationDto::from);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> unreadCount(@AuthenticationPrincipal UserPrincipal principal) {
        long count = notificationRepository.countByUserIdAndReadFalse(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("unreadCount", count)));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<NotificationDto>> markRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        Notification n = notificationRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> new ApiException("Notification not found", HttpStatus.NOT_FOUND));
        n.setRead(true);
        return ResponseEntity.ok(ApiResponse.ok(NotificationDto.from(notificationRepository.save(n))));
    }

    @PostMapping("/device-token")
    public ResponseEntity<ApiResponse<Void>> registerDeviceToken(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody DeviceTokenRequest req) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        DeviceToken token = deviceTokenRepository.findByUserIdAndToken(user.getId(), req.getToken())
                .orElseGet(() -> DeviceToken.builder().user(user).token(req.getToken()).platform(req.getPlatform()).build());
        token.setUpdatedAt(LocalDateTime.now());
        deviceTokenRepository.save(token);
        return ResponseEntity.ok(ApiResponse.ok("Device token registered", null));
    }

    @Data
    public static class DeviceTokenRequest {
        @NotBlank private String token;
        @NotBlank private String platform;
    }

    @Data
    public static class NotificationDto {
        private Long id;
        private String title;
        private String message;
        private String type;
        private Long referenceId;
        private boolean read;
        private LocalDateTime createdAt;

        public static NotificationDto from(Notification n) {
            NotificationDto dto = new NotificationDto();
            dto.setId(n.getId());
            dto.setTitle(n.getTitle());
            dto.setMessage(n.getMessage());
            dto.setType(n.getType());
            dto.setReferenceId(n.getReferenceId());
            dto.setRead(n.isRead());
            dto.setCreatedAt(n.getCreatedAt());
            return dto;
        }
    }
}
