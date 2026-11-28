package com.homecare.auth;

import com.homecare.admin.AuditLog;
import com.homecare.admin.AuditLogRepository;
import com.homecare.common.RoleName;
import com.homecare.common.VerificationStatus;
import com.homecare.customer.CustomerProfile;
import com.homecare.customer.CustomerProfileRepository;
import com.homecare.exception.ApiException;
import com.homecare.provider.ProviderDocument;
import com.homecare.provider.ProviderDocumentRepository;
import com.homecare.provider.ProviderProfile;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.security.JwtService;
import com.homecare.security.UserPrincipal;
import com.homecare.user.Role;
import com.homecare.user.RoleRepository;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderDocumentRepository providerDocumentRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final Map<String, OtpEntry> resetOtps = new ConcurrentHashMap<>();

    private record OtpEntry(String otp, Instant expiresAt) {}

    @Transactional
    public AuthDtos.AuthResponse registerCustomer(AuthDtos.CustomerRegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.getEmail())) {
            throw new ApiException("Email is already registered", HttpStatus.CONFLICT);
        }
        Role role = roleRepository.findByName(RoleName.CUSTOMER)
                .orElseThrow(() -> new ApiException("CUSTOMER role not configured", HttpStatus.INTERNAL_SERVER_ERROR));

        User user = userRepository.save(User.builder()
                .email(req.getEmail().trim().toLowerCase())
                .mobileNumber(req.getMobileNumber().trim())
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .firstName(req.getFirstName().trim())
                .lastName(req.getLastName().trim())
                .role(role)
                .active(true)
                .emailVerified(true)
                .build());

        customerProfileRepository.save(CustomerProfile.builder().user(user).build());
        return issueTokens(user, null);
    }

    @Transactional
    public AuthDtos.AuthResponse registerProvider(AuthDtos.ProviderRegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.getEmail())) {
            throw new ApiException("Email is already registered", HttpStatus.CONFLICT);
        }
        Role role = roleRepository.findByName(RoleName.PROVIDER)
                .orElseThrow(() -> new ApiException("PROVIDER role not configured", HttpStatus.INTERNAL_SERVER_ERROR));

        User user = userRepository.save(User.builder()
                .email(req.getEmail().trim().toLowerCase())
                .mobileNumber(req.getMobileNumber().trim())
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .firstName(req.getFirstName().trim())
                .lastName(req.getLastName().trim())
                .role(role)
                .active(true)
                .emailVerified(true)
                .build());

        ProviderProfile profile = providerProfileRepository.save(ProviderProfile.builder()
                .user(user)
                .specialization(req.getSpecialization())
                .experienceYears(req.getExperienceYears())
                .serviceArea(req.getServiceArea())
                .bio(req.getBio())
                .verificationStatus(VerificationStatus.PENDING)
                .build());

        if (req.getIdDocumentUrl() != null && !req.getIdDocumentUrl().isBlank()) {
            providerDocumentRepository.save(ProviderDocument.builder()
                    .provider(profile).documentType("IDENTITY").documentUrl(req.getIdDocumentUrl()).build());
        }
        if (req.getCertificateUrl() != null && !req.getCertificateUrl().isBlank()) {
            providerDocumentRepository.save(ProviderDocument.builder()
                    .provider(profile).documentType("CERTIFICATE").documentUrl(req.getCertificateUrl()).build());
        }

        auditLogRepository.save(AuditLog.builder()
                .actorUserId(user.getId()).action("PROVIDER_REGISTERED").entityType("PROVIDER")
                .entityId(profile.getId()).details("Provider registered and awaiting admin approval").build());

        return issueTokens(user, profile.getVerificationStatus().name());
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail().trim().toLowerCase(), req.getPassword()));

        User user = userRepository.findByEmailIgnoreCase(req.getEmail().trim())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        if (user.isBlocked() || !user.isActive()) {
            throw new ApiException("Account is blocked or inactive. Contact support.", HttpStatus.FORBIDDEN);
        }

        String providerStatus = null;
        if (user.getRole().getName() == RoleName.PROVIDER) {
            providerStatus = providerProfileRepository.findByUserId(user.getId())
                    .map(p -> p.getVerificationStatus().name())
                    .orElse(VerificationStatus.PENDING.name());
        }

        return issueTokens(user, providerStatus);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshTokenRequest req) {
        RefreshToken existing = refreshTokenRepository.findByToken(req.getRefreshToken())
                .orElseThrow(() -> new ApiException("Invalid refresh token", HttpStatus.UNAUTHORIZED));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException("Refresh token expired or revoked", HttpStatus.UNAUTHORIZED);
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        User user = existing.getUser();
        String providerStatus = user.getRole().getName() == RoleName.PROVIDER
                ? providerProfileRepository.findByUserId(user.getId()).map(p -> p.getVerificationStatus().name()).orElse(null)
                : null;
        return issueTokens(user, providerStatus);
    }

    @Transactional
    public void logout(Long userId) {
        refreshTokenRepository.deleteByUserId(userId);
    }

    @Transactional
    public void changePassword(Long userId, AuthDtos.ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
            throw new ApiException("Current password is incorrect", HttpStatus.BAD_REQUEST);
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    public String createPasswordResetOtp(String email) {
        String normalized = email.trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new ApiException("No account found with this email", HttpStatus.NOT_FOUND));
        String otp = String.valueOf(ThreadLocalRandom.current().nextInt(100000, 999999));
        resetOtps.put(normalized, new OtpEntry(otp, Instant.now().plusSeconds(600)));
        return otp;
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest req) {
        String normalized = req.getEmail().trim().toLowerCase();
        OtpEntry entry = resetOtps.get(normalized);
        if (entry == null || entry.expiresAt().isBefore(Instant.now()) || !entry.otp().equals(req.getOtpOrToken().trim())) {
            throw new ApiException("Invalid or expired OTP", HttpStatus.BAD_REQUEST);
        }
        User user = userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
        resetOtps.remove(normalized);
    }

    private AuthDtos.AuthResponse issueTokens(User user, String providerStatus) {
        UserPrincipal principal = new UserPrincipal(user);
        String accessToken = jwtService.generateAccessToken(principal);
        String refreshTokenValue = UUID.randomUUID().toString() + "-" + UUID.randomUUID();

        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .token(refreshTokenValue)
                .expiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()))
                .revoked(false)
                .build());

        return AuthDtos.AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenValue)
                .user(AuthDtos.UserSummary.builder()
                        .id(user.getId())
                        .email(user.getEmail())
                        .firstName(user.getFirstName())
                        .lastName(user.getLastName())
                        .mobileNumber(user.getMobileNumber())
                        .profileImageUrl(user.getProfileImageUrl())
                        .role(user.getRole().getName().name())
                        .providerVerificationStatus(providerStatus)
                        .build())
                .build();
    }
}
