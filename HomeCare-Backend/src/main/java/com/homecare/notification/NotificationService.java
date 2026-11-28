package com.homecare.notification;

import com.homecare.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final Optional<JavaMailSender> mailSender;

    public Notification notifyUser(User user, String title, String message, String type, Long referenceId) {
        Notification saved = notificationRepository.save(Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .referenceId(referenceId)
                .read(false)
                .build());

        try {
            messagingTemplate.convertAndSend("/topic/notifications/" + user.getId(), saved);
        } catch (Exception e) {
            log.debug("WebSocket notification skipped: {}", e.getMessage());
        }
        return saved;
    }

    @Async
    public void sendEmail(String to, String subject, String body) {
        if (mailSender.isEmpty()) {
            log.info("[DEV EMAIL] To: {} | Subject: {} | Body: {}", to, subject, body);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.get().send(msg);
        } catch (Exception e) {
            log.warn("Email send skipped (dev/unconfigured SMTP): {}", e.getMessage());
        }
    }
}
