package com.bookmyflight.backend.services;

import com.bookmyflight.backend.dto.BookingRequest;
import com.bookmyflight.backend.models.Booking;
import com.bookmyflight.backend.models.Deal;
import com.bookmyflight.backend.models.Flight;
import com.bookmyflight.backend.repositories.BookingRepository;
import com.bookmyflight.backend.repositories.FlightRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BookingService {
    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private FlightRepository flightRepository;

    @Autowired
    private DealService dealService;

    public Booking createBooking(BookingRequest request) {
        if (request == null || request.getFlightIds() == null || request.getFlightIds().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "At least one flight ID is required");
        }

        List<Flight> foundFlights = flightRepository.findAllById(request.getFlightIds());
        Map<Long, Flight> flightsById = foundFlights.stream()
                .collect(Collectors.toMap(Flight::getId, Function.identity()));

        List<Flight> orderedFlights = new ArrayList<>(request.getFlightIds().size());
        for (Long flightId : request.getFlightIds()) {
            Flight flight = flightsById.get(flightId);
            if (flight == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Flight not found: " + flightId);
            }
            orderedFlights.add(flight);
        }

        Map<Long, Double> discountMap = new HashMap<>();
        for (Deal deal : dealService.getActiveDeals()) {
            if (deal.getFlight() != null && deal.getDiscountPercentage() != null) {
                discountMap.put(deal.getFlight().getId(), deal.getDiscountPercentage());
            }
        }

        double computedTotal = 0.0;
        for (Flight flight : orderedFlights) {
            double basePrice = flight.getPrice() != null ? flight.getPrice() : 0.0;
            double rawDiscount = discountMap.getOrDefault(flight.getId(), 0.0);
            double clampedDiscount = Math.max(0.0, Math.min(100.0, rawDiscount));
            computedTotal += basePrice * (1.0 - (clampedDiscount / 100.0));
        }

        Booking booking = new Booking(request.getUserEmail(), orderedFlights, computedTotal, LocalDateTime.now());
        return bookingRepository.save(booking);
    }

    public List<Booking> getBookingsByUser(String email) {
        return bookingRepository.findByUserEmailIgnoreCase(email);
    }
}
