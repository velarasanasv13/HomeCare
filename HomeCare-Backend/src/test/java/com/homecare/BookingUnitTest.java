package com.homecare;

import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.booking.BookingService;
import com.homecare.common.BookingStatus;
import com.homecare.exception.ApiException;
import com.homecare.user.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingUnitTest {

    @Mock
    private BookingRepository bookingRepository;

    @InjectMocks
    private BookingService bookingService;

    @Test
    void cancelBooking_CompletedBooking_ThrowsBadRequest() {
        User customer = User.builder().id(10L).email("c@test.in").firstName("A").lastName("B").build();
        Booking completed = Booking.builder().id(99L).customer(customer).status(BookingStatus.COMPLETED).build();
        when(bookingRepository.findById(99L)).thenReturn(Optional.of(completed));

        assertThrows(ApiException.class, () -> bookingService.cancelBooking(10L, 99L, "Changed mind"));
    }
}
