package com.homecare.address;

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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<AddressDto>>> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<AddressDto> items = addressRepository
                .findByUserIdOrderByDefaultAddressDescCreatedAtDesc(principal.getId())
                .stream().map(AddressDto::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<AddressDto>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddressRequest req) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (req.isDefaultAddress()) {
            clearDefaults(principal.getId());
        }
        Address saved = addressRepository.save(Address.builder()
                .user(user)
                .label(req.getLabel().toUpperCase())
                .streetAddress(req.getStreetAddress())
                .landmark(req.getLandmark())
                .city(req.getCity())
                .state(req.getState())
                .postalCode(req.getPostalCode())
                .latitude(req.getLatitude())
                .longitude(req.getLongitude())
                .defaultAddress(req.isDefaultAddress())
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Address saved", AddressDto.from(saved)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<AddressDto>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AddressRequest req) {
        Address addr = addressRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> new ApiException("Address not found", HttpStatus.NOT_FOUND));
        if (req.isDefaultAddress()) {
            clearDefaults(principal.getId());
        }
        addr.setLabel(req.getLabel().toUpperCase());
        addr.setStreetAddress(req.getStreetAddress());
        addr.setLandmark(req.getLandmark());
        addr.setCity(req.getCity());
        addr.setState(req.getState());
        addr.setPostalCode(req.getPostalCode());
        addr.setLatitude(req.getLatitude());
        addr.setLongitude(req.getLongitude());
        addr.setDefaultAddress(req.isDefaultAddress());
        return ResponseEntity.ok(ApiResponse.ok("Address updated", AddressDto.from(addressRepository.save(addr))));
    }

    @PutMapping("/{id}/default")
    @Transactional
    public ResponseEntity<ApiResponse<AddressDto>> setDefault(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        Address addr = addressRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> new ApiException("Address not found", HttpStatus.NOT_FOUND));
        clearDefaults(principal.getId());
        addr.setDefaultAddress(true);
        return ResponseEntity.ok(ApiResponse.ok("Default address updated", AddressDto.from(addressRepository.save(addr))));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        Address addr = addressRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> new ApiException("Address not found", HttpStatus.NOT_FOUND));
        addressRepository.delete(addr);
        return ResponseEntity.ok(ApiResponse.ok("Address deleted", null));
    }

    private void clearDefaults(Long userId) {
        List<Address> existing = addressRepository.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId);
        existing.forEach(a -> a.setDefaultAddress(false));
        addressRepository.saveAll(existing);
    }

    @Data
    public static class AddressRequest {
        @NotBlank private String label = "HOME";
        @NotBlank private String streetAddress;
        private String landmark;
        @NotBlank private String city;
        @NotBlank private String state;
        @NotBlank private String postalCode;
        private Double latitude;
        private Double longitude;
        private boolean defaultAddress;
    }

    @Data
    public static class AddressDto {
        private Long id;
        private String label;
        private String streetAddress;
        private String landmark;
        private String city;
        private String state;
        private String postalCode;
        private Double latitude;
        private Double longitude;
        private boolean defaultAddress;

        public static AddressDto from(Address a) {
            AddressDto dto = new AddressDto();
            dto.setId(a.getId());
            dto.setLabel(a.getLabel());
            dto.setStreetAddress(a.getStreetAddress());
            dto.setLandmark(a.getLandmark());
            dto.setCity(a.getCity());
            dto.setState(a.getState());
            dto.setPostalCode(a.getPostalCode());
            dto.setLatitude(a.getLatitude());
            dto.setLongitude(a.getLongitude());
            dto.setDefaultAddress(a.isDefaultAddress());
            return dto;
        }
    }
}
