package com.homecare.config;

import com.homecare.address.Address;
import com.homecare.address.AddressRepository;
import com.homecare.admin.PlatformSetting;
import com.homecare.admin.PlatformSettingRepository;
import com.homecare.availability.ProviderAvailability;
import com.homecare.availability.ProviderAvailabilityRepository;
import com.homecare.category.ServiceCategory;
import com.homecare.category.ServiceCategoryRepository;
import com.homecare.common.RoleName;
import com.homecare.common.VerificationStatus;
import com.homecare.customer.CustomerProfile;
import com.homecare.customer.CustomerProfileRepository;
import com.homecare.payment.Coupon;
import com.homecare.payment.CouponRepository;
import com.homecare.provider.ProviderProfile;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.provider.ProviderService;
import com.homecare.provider.ProviderServiceRepository;
import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import com.homecare.user.Role;
import com.homecare.user.RoleRepository;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final ProviderAvailabilityRepository availabilityRepository;
    private final ServiceCategoryRepository categoryRepository;
    private final HomeServiceRepository serviceRepository;
    private final AddressRepository addressRepository;
    private final CouponRepository couponRepository;
    private final PlatformSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        Role customerRole = ensureRole(RoleName.CUSTOMER);
        Role providerRole = ensureRole(RoleName.PROVIDER);
        Role adminRole = ensureRole(RoleName.ADMIN);

        ensureSetting("COMMISSION_PERCENT", "15.0");
        ensureSetting("TAX_PERCENT", "18.0");

        if (userRepository.findByEmailIgnoreCase("admin@homecare.in").isEmpty()) {
            userRepository.save(User.builder()
                    .email("admin@homecare.in")
                    .mobileNumber("+919800000001")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .firstName("HomeCare")
                    .lastName("Admin")
                    .role(adminRole)
                    .active(true)
                    .emailVerified(true)
                    .build());
        }

        if (userRepository.findByEmailIgnoreCase("customer@homecare.in").isEmpty()) {
            User customer = userRepository.save(User.builder()
                    .email("customer@homecare.in")
                    .mobileNumber("+919876543210")
                    .passwordHash(passwordEncoder.encode("Customer@123"))
                    .firstName("Aarav")
                    .lastName("Sharma")
                    .role(customerRole)
                    .active(true)
                    .emailVerified(true)
                    .build());
            customerProfileRepository.save(CustomerProfile.builder().user(customer).build());
            addressRepository.save(Address.builder()
                    .user(customer)
                    .label("HOME")
                    .streetAddress("402, Lotus Residency, Indiranagar 100ft Road")
                    .landmark("Near Metro Station")
                    .city("Bengaluru")
                    .state("Karnataka")
                    .postalCode("560038")
                    .latitude(12.9716)
                    .longitude(77.5946)
                    .defaultAddress(true)
                    .build());
        }

        if (categoryRepository.count() == 0) {
            List<ServiceCategory> categories = List.of(
                cat("Plumbing", "plumbing", "Leak repairs, pipe fitting, taps & bathroom fixtures", "water-pump", 1),
                cat("Electrical", "electrical", "Wiring, switches, MCBs, fans & lighting installation", "flash", 2),
                cat("Carpentry", "carpentry", "Door hinges, furniture repair, shelves & woodwork", "hammer", 3),
                cat("Cleaning", "cleaning", "Deep home cleaning, kitchen, bathroom & sofa sanitization", "broom", 4),
                cat("AC Services", "ac-services", "AC servicing, gas refill, installation & cooling repair", "air-conditioner", 5),
                cat("Painting", "painting", "Interior & exterior wall painting, waterproofing & texture", "format-paint", 6),
                cat("Appliance Repair", "appliance-repair", "Washing machine, refrigerator, microwave & RO repair", "washing-machine", 7),
                cat("Pest Control", "pest-control", "Cockroach, termite, mosquito & general pest treatment", "bug", 8)
            );
            categoryRepository.saveAll(categories);

            ServiceCategory plumbing = categories.get(0);
            ServiceCategory electrical = categories.get(1);
            ServiceCategory carpentry = categories.get(2);
            ServiceCategory cleaning = categories.get(3);
            ServiceCategory ac = categories.get(4);
            ServiceCategory painting = categories.get(5);
            ServiceCategory appliance = categories.get(6);
            ServiceCategory pest = categories.get(7);

            List<HomeService> services = serviceRepository.saveAll(List.of(
                svc(plumbing, "Tap & Mixer Repair", "Fix leaking kitchen or bathroom taps, washers, and mixer cartridges.", "399", "299", "999", 45, "Inspection, washer replacement, leak testing", true),
                svc(plumbing, "Pipe Leakage & Blockage", "Under-sink and concealed pipe leak detection and drain unclogging.", "599", "449", "1999", 60, "Pressure check, joint sealing, drain clearing", true),
                svc(electrical, "Switchboard & Socket Repair", "Replace burnt sockets, modular switches, and regulator modules.", "349", "249", "899", 45, "Safety check, wiring inspection, switch replacement", true),
                svc(electrical, "Ceiling Fan & Light Installation", "Safe installation of ceiling fans, chandeliers, and LED fixtures.", "499", "349", "1299", 60, "Mounting, regulator setup, load testing", false),
                svc(carpentry, "Door Lock & Hinge Repair", "Fix jammed doors, replace hinges, tower bolts, and smart locks.", "449", "349", "1499", 60, "Alignment, hinge tightening, lock fitting", false),
                svc(cleaning, "Full Home Deep Cleaning", "Intensive room-by-room sanitization, scrubbing, and vacuuming.", "2499", "1999", "4999", 240, "Floor scrubbing, kitchen degreasing, bathroom descaling", false),
                svc(ac, "Split AC Foam Jet Servicing", "Complete indoor & outdoor unit jet wash, filter & drain cleaning.", "599", "499", "1199", 60, "Coil jet wash, drain flush, cooling check", false),
                svc(painting, "1BHK Wall Repainting", "Premium washable emulsion painting with putty touch-up.", "4999", "3999", "9999", 480, "Surface masking, primer coat, 2 finish coats", false),
                svc(appliance, "Washing Machine Repair", "Front-load & top-load drum, motor, and inlet valve repair.", "549", "399", "1999", 75, "Diagnostics, filter clean, spin test", false),
                svc(pest, "Complete Home Pest Control", "Odorless gel & spray treatment for cockroaches, ants, and spiders.", "899", "699", "1999", 90, "Herbal gel baiting, perimeter spray, 90-day warranty", false)
            ));

            seedProvider("rajesh.plumber@homecare.in", "Rajesh", "Kumar", "Plumbing & Pipe Specialist", 8, "Indiranagar, Koramangala, HSR", 12.975, 77.605, true, services.subList(0, 2), providerRole);
            seedProvider("vikram.electric@homecare.in", "Vikram", "Nair", "Certified Master Electrician", 10, "Bengaluru Central & East", 12.968, 77.590, true, services.subList(2, 4), providerRole);
            seedProvider("sneha.clean@homecare.in", "Sneha", "Patel", "Home Cleaning & AC Care Pro", 6, "Bengaluru South & West", 12.961, 77.582, false, services.subList(5, 7), providerRole);
        }

        if (couponRepository.findByCodeIgnoreCaseAndActiveTrue("WELCOME25").isEmpty()) {
            couponRepository.save(Coupon.builder()
                    .code("WELCOME25")
                    .description("Get 25% OFF on your first HomeCare booking")
                    .discountType("PERCENTAGE")
                    .discountValue(new BigDecimal("25"))
                    .maxDiscount(new BigDecimal("300"))
                    .minOrderAmount(new BigDecimal("399"))
                    .validFrom(LocalDate.now().minusDays(1))
                    .validUntil(LocalDate.now().plusYears(1))
                    .active(true)
                    .build());
        }
    }

    private Role ensureRole(RoleName name) {
        return roleRepository.findByName(name)
                .orElseGet(() -> roleRepository.save(Role.builder().name(name).build()));
    }

    private void ensureSetting(String key, String value) {
        if (settingRepository.findBySettingKey(key).isEmpty()) {
            settingRepository.save(PlatformSetting.builder().settingKey(key).settingValue(value).build());
        }
    }

    private ServiceCategory cat(String name, String slug, String desc, String icon, int order) {
        return ServiceCategory.builder()
                .name(name).slug(slug).description(desc).iconName(icon).displayOrder(order).active(true).build();
    }

    private HomeService svc(ServiceCategory cat, String name, String desc, String base, String min, String max, int mins, String inclusions, boolean emergency) {
        return HomeService.builder()
                .category(cat).name(name).description(desc)
                .basePrice(new BigDecimal(base)).minPrice(new BigDecimal(min)).maxPrice(new BigDecimal(max))
                .estimatedDurationMinutes(mins).inclusions(inclusions)
                .additionalChargesInfo("Spare parts billed separately upon customer approval.")
                .emergencyEligible(emergency).active(true)
                .averageRating(new BigDecimal("4.85")).totalReviews(124)
                .build();
    }

    private void seedProvider(String email, String first, String last, String spec, int exp, String area, double lat, double lng, boolean emergency, List<HomeService> services, Role role) {
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) return;
        User user = userRepository.save(User.builder()
                .email(email)
                .mobileNumber("+919900011223")
                .passwordHash(passwordEncoder.encode("Provider@123"))
                .firstName(first).lastName(last)
                .role(role).active(true).emailVerified(true).build());
        ProviderProfile profile = providerProfileRepository.save(ProviderProfile.builder()
                .user(user).specialization(spec).experienceYears(exp).serviceArea(area)
                .bio("Background-verified specialist with " + exp + "+ years of residential experience.")
                .verificationStatus(VerificationStatus.APPROVED)
                .averageRating(new BigDecimal("4.90")).totalReviews(86).completedJobs(210)
                .baseLatitude(lat).baseLongitude(lng).availableForEmergency(emergency).online(true)
                .build());
        for (HomeService svc : services) {
            providerServiceRepository.save(ProviderService.builder()
                    .provider(profile).service(svc).customPrice(svc.getBasePrice()).active(true).build());
        }
        for (DayOfWeek day : DayOfWeek.values()) {
            availabilityRepository.save(ProviderAvailability.builder()
                    .provider(profile).dayOfWeek(day)
                    .startTime(LocalTime.of(8, 0)).endTime(LocalTime.of(20, 0)).available(true).build());
        }
    }
}
