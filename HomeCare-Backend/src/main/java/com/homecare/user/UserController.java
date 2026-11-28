package com.homecare.user;

import com.homecare.auth.AuthDtos;
import com.homecare.common.ApiResponse;
import com.homecare.common.RoleName;
import com.homecare.exception.ApiException;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthDtos.UserSummary>> getMe(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return ResponseEntity.ok(ApiResponse.ok(toSummary(user)));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<AuthDtos.UserSummary>> updateMe(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setMobileNumber(request.getMobileNumber().trim());
        if (request.getProfileImageUrl() != null) {
            user.setProfileImageUrl(request.getProfileImageUrl());
        }
        userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated", toSummary(user)));
    }

    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse<Void>> deleteAccount(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setActive(false);
        userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.ok("Account deactivated", null));
    }

    private AuthDtos.UserSummary toSummary(User user) {
        String status = user.getRole().getName() == RoleName.PROVIDER
                ? providerProfileRepository.findByUserId(user.getId()).map(p -> p.getVerificationStatus().name()).orElse(null)
                : null;
        return AuthDtos.UserSummary.builder()
                .id(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .mobileNumber(user.getMobileNumber())
                .profileImageUrl(user.getProfileImageUrl())
                .role(user.getRole().getName().name())
                .providerVerificationStatus(status)
                .build();
    }

    @Data
    public static class UpdateProfileRequest {
        @NotBlank private String firstName;
        @NotBlank private String lastName;
        @NotBlank private String mobileNumber;
        private String profileImageUrl;
    }
}
