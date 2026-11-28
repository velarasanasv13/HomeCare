package com.homecare.booking;

import com.homecare.address.Address;
import com.homecare.address.AddressRepository;
import com.homecare.admin.PlatformSetting;
import com.homecare.admin.PlatformSettingRepository;
import com.homecare.availability.ProviderBlockedDateRepository;
import com.homecare.common.BookingStatus;
import com.homecare.common.VerificationStatus;
import com.homecare.customer.CustomerProfileRepository;
import com.homecare.exception.ApiException;
import com.homecare.notification.NotificationService;
import com.homecare.payment.Coupon;
import com.homecare.payment.CouponRepository;
import com.homecare.provider.ProviderProfile;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.provider.ProviderService;
import com.homecare.provider.ProviderServiceRepository;
import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingImageRepository bookingImageRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final ProviderProfileRepository providerRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final ProviderBlockedDateRepository blockedDateRepository;
    private final HomeServiceRepository serviceRepository;
    private final AddressRepository addressRepository;
    private final CouponRepository couponRepository;
    private final PlatformSettingRepository settingRepository;
    private final NotificationService notificationService;

    private static final Set<BookingStatus> INACTIVE_STATUSES = Set.of(BookingStatus.CANCELLED, BookingStatus.REJECTED);

    public BookingDtos.PriceEstimateResponse estimatePrice(BookingDtos.PriceEstimateRequest req) {
        HomeService svc = serviceRepository.findById(req.getServiceId())
                .orElseThrow(() -> new ApiException("Service not found", HttpStatus.NOT_FOUND));

        BigDecimal base = svc.getBasePrice();
        if (req.getProviderId() != null) {
            base = providerServiceRepository.findByProviderIdAndServiceId(req.getProviderId(), svc.getId())
                    .map(ProviderService::getCustomPrice)
                    .orElse(svc.getBasePrice());
        }

        BigDecimal emergencyFee = req.isEmergency() ? new BigDecimal("199.00") : BigDecimal.ZERO;
        BigDecimal subtotal = base.add(emergencyFee);
        BigDecimal discount = calculateDiscount(req.getCouponCode(), subtotal);
        BigDecimal taxable = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal taxPercent = settingRepository.findBySettingKey("TAX_PERCENT")
                .map(PlatformSetting::getSettingValue).map(BigDecimal::new).orElse(new BigDecimal("18.0"));
        BigDecimal tax = taxable.multiply(taxPercent).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax);

        return BookingDtos.PriceEstimateResponse.builder()
                .basePrice(base)
                .emergencyFee(emergencyFee)
                .discountAmount(discount)
                .taxAmount(tax)
                .totalAmount(total)
                .currency("INR")
                .build();
    }

    @Transactional
    public BookingDtos.BookingResponse createBooking(Long customerId, BookingDtos.CreateBookingRequest req) {
        if (req.getAppointmentDate().isBefore(LocalDate.now())) {
            throw new ApiException("Appointment date cannot be in the past", HttpStatus.BAD_REQUEST);
        }

        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ApiException("Customer not found", HttpStatus.NOT_FOUND));
        HomeService service = serviceRepository.findById(req.getServiceId())
                .orElseThrow(() -> new ApiException("Service not found", HttpStatus.NOT_FOUND));
        Address address = addressRepository.findByIdAndUserId(req.getAddressId(), customerId)
                .orElseThrow(() -> new ApiException("Address not found for customer", HttpStatus.NOT_FOUND));

        ProviderProfile provider = resolveProvider(req.getProviderId(), service.getId(), req.getAppointmentDate(), req.getTimeSlot(), req.isEmergency());

        if (provider.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ApiException("Selected provider is not approved", HttpStatus.BAD_REQUEST);
        }
        if (blockedDateRepository.existsByProviderIdAndBlockedDate(provider.getId(), req.getAppointmentDate())) {
            throw new ApiException("Provider is unavailable on the selected date", HttpStatus.CONFLICT);
        }

        // Concurrency-safe double booking check with PESSIMISTIC_WRITE lock
        List<Booking> conflicts = bookingRepository.findConflictingBookingsForUpdate(
                provider.getId(), req.getAppointmentDate(), req.getTimeSlot(), INACTIVE_STATUSES);
        if (!conflicts.isEmpty()) {
            throw new ApiException("This technician is already booked for the selected date and time slot", HttpStatus.CONFLICT);
        }

        BookingDtos.PriceEstimateRequest estReq = new BookingDtos.PriceEstimateRequest();
        estReq.setServiceId(service.getId());
        estReq.setProviderId(provider.getId());
        estReq.setEmergency(req.isEmergency());
        estReq.setCouponCode(req.getCouponCode());
        BookingDtos.PriceEstimateResponse est = estimatePrice(estReq);

        String code = "HC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Booking booking = bookingRepository.save(Booking.builder()
                .bookingCode(code)
                .customer(customer)
                .provider(provider)
                .service(service)
                .address(address)
                .status(BookingStatus.PENDING)
                .appointmentDate(req.getAppointmentDate())
                .timeSlot(req.getTimeSlot())
                .problemDescription(req.getProblemDescription())
                .emergency(req.isEmergency())
                .estimatedPrice(est.getBasePrice().add(est.getEmergencyFee()))
                .additionalCharges(BigDecimal.ZERO)
                .discountAmount(est.getDiscountAmount())
                .taxAmount(est.getTaxAmount())
                .totalAmount(est.getTotalAmount())
                .couponCode(req.getCouponCode())
                .build());

        if (req.getImageUrls() != null) {
            for (String url : req.getImageUrls()) {
                bookingImageRepository.save(BookingImage.builder()
                        .booking(booking).imageUrl(url).uploadedBy("CUSTOMER").build());
            }
        }

        historyRepository.save(BookingStatusHistory.builder()
                .booking(booking).previousStatus(null).newStatus(BookingStatus.PENDING)
                .changedByUserId(customerId).remarks("Booking created").build());

        customerProfileRepository.findByUserId(customerId).ifPresent(cp -> {
            cp.setTotalBookings(cp.getTotalBookings() + 1);
            customerProfileRepository.save(cp);
        });

        notificationService.notifyUser(customer, "Booking Created",
                "Your booking " + code + " for " + service.getName() + " is pending confirmation.", "BOOKING", booking.getId());
        notificationService.notifyUser(provider.getUser(), "New Booking Request",
                "New " + (req.isEmergency() ? "EMERGENCY " : "") + "request " + code + " on " + req.getAppointmentDate() + " at " + req.getTimeSlot(),
                "BOOKING", booking.getId());

        return toResponse(booking);
    }

    public Page<BookingDtos.BookingResponse> listCustomerBookings(Long customerId, BookingStatus status, int page, int size) {
        PageRequest pr = PageRequest.of(page, size);
        Page<Booking> bookings = status != null
                ? bookingRepository.findByCustomerIdAndStatusOrderByCreatedAtDesc(customerId, status, pr)
                : bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pr);
        return bookings.map(this::toResponse);
    }

    public Page<BookingDtos.BookingResponse> listProviderBookings(Long providerUserId, BookingStatus status, int page, int size) {
        ProviderProfile provider = providerRepository.findByUserId(providerUserId)
                .orElseThrow(() -> new ApiException("Provider profile not found", HttpStatus.NOT_FOUND));
        PageRequest pr = PageRequest.of(page, size);
        Page<Booking> bookings = status != null
                ? bookingRepository.findByProviderIdAndStatusOrderByCreatedAtDesc(provider.getId(), status, pr)
                : bookingRepository.findByProviderIdOrderByCreatedAtDesc(provider.getId(), pr);
        return bookings.map(this::toResponse);
    }

    public BookingDtos.BookingResponse getBooking(Long userId, String role, Long bookingId) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if ("CUSTOMER".equals(role) && !b.getCustomer().getId().equals(userId)) {
            throw new ApiException("Unauthorized access to booking", HttpStatus.FORBIDDEN);
        }
        if ("PROVIDER".equals(role) && (b.getProvider() == null || !b.getProvider().getUser().getId().equals(userId))) {
            throw new ApiException("Unauthorized access to booking", HttpStatus.FORBIDDEN);
        }
        return toResponse(b);
    }

    @Transactional
    public BookingDtos.BookingResponse cancelBooking(Long customerId, Long bookingId, String reason) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!b.getCustomer().getId().equals(customerId)) {
            throw new ApiException("Only the booking owner can cancel", HttpStatus.FORBIDDEN);
        }
        if (b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.IN_PROGRESS) {
            throw new ApiException("Completed or in-progress bookings cannot be cancelled", HttpStatus.BAD_REQUEST);
        }
        BookingStatus prev = b.getStatus();
        b.setStatus(BookingStatus.CANCELLED);
        b.setCancellationReason(reason);
        b.setCancelledBy("CUSTOMER");
        bookingRepository.save(b);

        historyRepository.save(BookingStatusHistory.builder()
                .booking(b).previousStatus(prev).newStatus(BookingStatus.CANCELLED)
                .changedByUserId(customerId).remarks(reason).build());

        if (b.getProvider() != null) {
            notificationService.notifyUser(b.getProvider().getUser(), "Booking Cancelled",
                    "Booking " + b.getBookingCode() + " was cancelled by the customer.", "BOOKING", b.getId());
        }
        return toResponse(b);
    }

    @Transactional
    public BookingDtos.BookingResponse rescheduleBooking(Long customerId, Long bookingId, BookingDtos.RescheduleBookingRequest req) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!b.getCustomer().getId().equals(customerId)) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }
        if (b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.CANCELLED) {
            throw new ApiException("Cannot reschedule this booking", HttpStatus.BAD_REQUEST);
        }
        if (b.getProvider() != null) {
            List<Booking> conflicts = bookingRepository.findConflictingBookingsForUpdate(
                    b.getProvider().getId(), req.getAppointmentDate(), req.getTimeSlot(), INACTIVE_STATUSES);
            if (conflicts.stream().anyMatch(c -> !c.getId().equals(b.getId()))) {
                throw new ApiException("Selected slot is unavailable", HttpStatus.CONFLICT);
            }
        }
        b.setAppointmentDate(req.getAppointmentDate());
        b.setTimeSlot(req.getTimeSlot());
        return toResponse(bookingRepository.save(b));
    }

    @Transactional
    public BookingDtos.BookingResponse acceptBooking(Long providerUserId, Long bookingId) {
        Booking b = verifyProviderOwnership(providerUserId, bookingId);
        if (b.getStatus() != BookingStatus.PENDING) {
            throw new ApiException("Only PENDING bookings can be accepted", HttpStatus.BAD_REQUEST);
        }
        return transitionStatus(b, BookingStatus.ACCEPTED, providerUserId, "Accepted by technician");
    }

    @Transactional
    public BookingDtos.BookingResponse rejectBooking(Long providerUserId, Long bookingId, String reason) {
        Booking b = verifyProviderOwnership(providerUserId, bookingId);
        if (b.getStatus() != BookingStatus.PENDING) {
            throw new ApiException("Only PENDING bookings can be rejected", HttpStatus.BAD_REQUEST);
        }
        b.setRejectionReason(reason);
        return transitionStatus(b, BookingStatus.REJECTED, providerUserId, reason);
    }

    @Transactional
    public BookingDtos.BookingResponse updateProviderStatus(Long providerUserId, Long bookingId, BookingStatus nextStatus, String remarks) {
        Booking b = verifyProviderOwnership(providerUserId, bookingId);
        validateTransition(b.getStatus(), nextStatus);
        if (nextStatus == BookingStatus.COMPLETED) {
            ProviderProfile p = b.getProvider();
            p.setCompletedJobs(p.getCompletedJobs() + 1);
            providerRepository.save(p);
        }
        return transitionStatus(b, nextStatus, providerUserId, remarks);
    }

    private Booking verifyProviderOwnership(Long providerUserId, Long bookingId) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (b.getProvider() == null || !b.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ApiException("Booking is not assigned to you", HttpStatus.FORBIDDEN);
        }
        if (b.getProvider().getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ApiException("Only approved providers can manage bookings", HttpStatus.FORBIDDEN);
        }
        return b;
    }

    private void validateTransition(BookingStatus current, BookingStatus next) {
        boolean valid = switch (current) {
            case ACCEPTED, CONFIRMED -> next == BookingStatus.ON_THE_WAY || next == BookingStatus.IN_PROGRESS;
            case ON_THE_WAY -> next == BookingStatus.ARRIVED;
            case ARRIVED -> next == BookingStatus.IN_PROGRESS;
            case IN_PROGRESS -> next == BookingStatus.COMPLETED;
            default -> false;
        };
        if (!valid) {
            throw new ApiException("Invalid booking status transition: " + current + " -> " + next, HttpStatus.BAD_REQUEST);
        }
    }

    private BookingDtos.BookingResponse transitionStatus(Booking b, BookingStatus next, Long actorId, String remarks) {
        BookingStatus prev = b.getStatus();
        b.setStatus(next);
        bookingRepository.save(b);
        historyRepository.save(BookingStatusHistory.builder()
                .booking(b).previousStatus(prev).newStatus(next)
                .changedByUserId(actorId).remarks(remarks).build());
        notificationService.notifyUser(b.getCustomer(), "Booking " + next.name().replace('_', ' '),
                "Booking " + b.getBookingCode() + " is now " + next.name().replace('_', ' '), "BOOKING", b.getId());
        return toResponse(b);
    }

    private ProviderProfile resolveProvider(Long requestedProviderId, Long serviceId, LocalDate date, String slot, boolean emergency) {
        if (requestedProviderId != null) {
            return providerRepository.findById(requestedProviderId)
                    .orElseThrow(() -> new ApiException("Provider not found", HttpStatus.NOT_FOUND));
        }
        List<ProviderProfile> candidates = emergency
                ? providerRepository.findByVerificationStatusAndAvailableForEmergencyTrueAndOnlineTrue(VerificationStatus.APPROVED)
                : providerRepository.findByVerificationStatusAndOnlineTrue(VerificationStatus.APPROVED);

        for (ProviderProfile p : candidates) {
            boolean offersService = providerServiceRepository.findByProviderIdAndServiceId(p.getId(), serviceId).isPresent();
            boolean blocked = blockedDateRepository.existsByProviderIdAndBlockedDate(p.getId(), date);
            boolean busy = !bookingRepository.findConflictingBookingsForUpdate(p.getId(), date, slot, INACTIVE_STATUSES).isEmpty();
            if (offersService && !blocked && !busy) {
                return p;
            }
        }
        return candidates.stream().findFirst()
                .orElseThrow(() -> new ApiException("No approved technicians are currently available", HttpStatus.NOT_FOUND));
    }

    private BigDecimal calculateDiscount(String couponCode, BigDecimal subtotal) {
        if (couponCode == null || couponCode.isBlank()) return BigDecimal.ZERO;
        Coupon coupon = couponRepository.findByCodeIgnoreCaseAndActiveTrue(couponCode.trim())
                .orElseThrow(() -> new ApiException("Invalid or expired coupon code", HttpStatus.BAD_REQUEST));
        LocalDate today = LocalDate.now();
        if ((coupon.getValidFrom() != null && today.isBefore(coupon.getValidFrom()))
                || (coupon.getValidUntil() != null && today.isAfter(coupon.getValidUntil()))) {
            throw new ApiException("Coupon has expired", HttpStatus.BAD_REQUEST);
        }
        if (coupon.getMinOrderAmount() != null && subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new ApiException("Minimum order of ₹" + coupon.getMinOrderAmount() + " required for this coupon", HttpStatus.BAD_REQUEST);
        }
        BigDecimal disc = "PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())
                ? subtotal.multiply(coupon.getDiscountValue()).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP)
                : coupon.getDiscountValue();
        if (coupon.getMaxDiscount() != null && disc.compareTo(coupon.getMaxDiscount()) > 0) {
            disc = coupon.getMaxDiscount();
        }
        return disc;
    }

    public BookingDtos.BookingResponse toResponse(Booking b) {
        List<String> images = bookingImageRepository.findByBookingId(b.getId())
                .stream().map(BookingImage::getImageUrl).toList();
        return BookingDtos.BookingResponse.builder()
                .id(b.getId())
                .bookingCode(b.getBookingCode())
                .status(b.getStatus().name())
                .appointmentDate(b.getAppointmentDate())
                .timeSlot(b.getTimeSlot())
                .problemDescription(b.getProblemDescription())
                .emergency(b.isEmergency())
                .estimatedPrice(b.getEstimatedPrice())
                .additionalCharges(b.getAdditionalCharges())
                .discountAmount(b.getDiscountAmount())
                .taxAmount(b.getTaxAmount())
                .totalAmount(b.getTotalAmount())
                .couponCode(b.getCouponCode())
                .cancellationReason(b.getCancellationReason())
                .rejectionReason(b.getRejectionReason())
                .serviceId(b.getService().getId())
                .serviceName(b.getService().getName())
                .categoryName(b.getService().getCategory().getName())
                .customerId(b.getCustomer().getId())
                .customerName(b.getCustomer().getFullName())
                .customerMobile(b.getCustomer().getMobileNumber())
                .providerId(b.getProvider() != null ? b.getProvider().getId() : null)
                .providerName(b.getProvider() != null ? b.getProvider().getUser().getFullName() : "Auto-Assigning")
                .providerMobile(b.getProvider() != null ? b.getProvider().getUser().getMobileNumber() : null)
                .addressSummary(b.getAddress().getStreetAddress() + ", " + b.getAddress().getCity())
                .addressLat(b.getAddress().getLatitude())
                .addressLng(b.getAddress().getLongitude())
                .images(images)
                .createdAt(b.getCreatedAt())
                .build();
    }
}
