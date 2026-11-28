package com.homecare.chat;

import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import com.homecare.security.UserPrincipal;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings/{bookingId}/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @GetMapping
    @Transactional
    public ResponseEntity<ApiResponse<List<ChatMessageDto>>> getMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long bookingId) {
        ChatConversation conv = getOrCreateAuthorizedConversation(principal.getId(), bookingId);
        List<ChatMessageDto> msgs = messageRepository.findByConversationIdOrderBySentAtAsc(conv.getId())
                .stream().map(ChatMessageDto::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(msgs));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<ChatMessageDto>> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long bookingId,
            @Valid @RequestBody SendMessageRequest req) {
        ChatConversation conv = getOrCreateAuthorizedConversation(principal.getId(), bookingId);
        User sender = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        ChatMessage saved = messageRepository.save(ChatMessage.builder()
                .conversation(conv)
                .sender(sender)
                .content(req.getContent())
                .imageUrl(req.getImageUrl())
                .read(false)
                .build());

        ChatMessageDto dto = ChatMessageDto.from(saved);
        messagingTemplate.convertAndSend("/topic/chat/" + bookingId, dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(dto));
    }

    private ChatConversation getOrCreateAuthorizedConversation(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (booking.getProvider() == null) {
            throw new ApiException("Chat is available once a technician is assigned", HttpStatus.BAD_REQUEST);
        }
        boolean isCustomer = booking.getCustomer().getId().equals(userId);
        boolean isProvider = booking.getProvider().getUser().getId().equals(userId);
        if (!isCustomer && !isProvider) {
            throw new ApiException("Unauthorized chat access", HttpStatus.FORBIDDEN);
        }
        return conversationRepository.findByBookingId(bookingId)
                .orElseGet(() -> conversationRepository.save(ChatConversation.builder()
                        .booking(booking)
                        .customer(booking.getCustomer())
                        .provider(booking.getProvider().getUser())
                        .build()));
    }

    @Data
    public static class SendMessageRequest {
        @NotBlank private String content;
        private String imageUrl;
    }

    @Data
    public static class ChatMessageDto {
        private Long id;
        private Long senderId;
        private String senderName;
        private String content;
        private String imageUrl;
        private boolean read;
        private LocalDateTime sentAt;

        public static ChatMessageDto from(ChatMessage m) {
            ChatMessageDto dto = new ChatMessageDto();
            dto.setId(m.getId());
            dto.setSenderId(m.getSender().getId());
            dto.setSenderName(m.getSender().getFullName());
            dto.setContent(m.getContent());
            dto.setImageUrl(m.getImageUrl());
            dto.setRead(m.isRead());
            dto.setSentAt(m.getSentAt());
            return dto;
        }
    }
}
