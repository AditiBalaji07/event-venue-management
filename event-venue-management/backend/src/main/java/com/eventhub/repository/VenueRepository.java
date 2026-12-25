package com.eventhub.repository;

import com.eventhub.entity.Venue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VenueRepository extends JpaRepository<Venue, Long> {
    boolean existsByVenueCodeIgnoreCase(String venueCode);
    boolean existsByVenueCodeIgnoreCaseAndVenueIdNot(String venueCode, Long venueId);
    Optional<Venue> findByVenueCodeIgnoreCase(String venueCode);
}
