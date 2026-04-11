package com.bookmyflight.backend.controllers;

import com.bookmyflight.backend.dto.BookingRequest;
import com.bookmyflight.backend.models.Booking;
import com.bookmyflight.backend.services.BookingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    @Autowired
    private BookingService bookingService;

    @PostMapping
    public Booking createBooking(@RequestBody BookingRequest request, Authentication authentication) {
        request.setUserEmail(authentication.getName());
        return bookingService.createBooking(request);
    }

    @GetMapping("/{email}")
    public List<Booking> getUserBookings(@PathVariable String email, Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && !authentication.getName().equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return bookingService.getBookingsByUser(authentication.getName().equalsIgnoreCase(email) ? authentication.getName() : email);
    }
}
