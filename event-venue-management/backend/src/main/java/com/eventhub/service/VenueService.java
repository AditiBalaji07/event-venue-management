package com.eventhub.service;

import com.eventhub.dto.VenueDto;
import com.eventhub.entity.Session;
import com.eventhub.entity.Venue;
import com.eventhub.exception.BusinessConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.SessionRepository;
import com.eventhub.repository.VenueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class VenueService {

    private final VenueRepository venueRepository;
    private final SessionRepository sessionRepository;

    public VenueService(VenueRepository venueRepository, SessionRepository sessionRepository) {
        this.venueRepository = venueRepository;
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public List<VenueDto> findAll(String search) {
        List<Venue> venues = venueRepository.findAll();
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return venues.stream()
                .filter(v -> query.isEmpty()
                        || v.getVenueCode().toLowerCase(Locale.ROOT).contains(query)
                        || v.getVenueName().toLowerCase(Locale.ROOT).contains(query)
                        || v.getCity().toLowerCase(Locale.ROOT).contains(query)
                        || (v.getFacilities() != null && v.getFacilities().toLowerCase(Locale.ROOT).contains(query)))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public VenueDto findById(Long id) {
        Venue venue = getEntity(id);
        return toDto(venue);
    }

    public VenueDto create(VenueDto dto) {
        String code = dto.getVenueCode().trim().toUpperCase(Locale.ROOT);
        if (venueRepository.existsByVenueCodeIgnoreCase(code)) {
            throw new BusinessConflictException("Venue code '" + code + "' already exists.");
        }
        Venue venue = new Venue();
        applyFields(venue, dto, code);
        return toDto(venueRepository.save(venue));
    }

    public VenueDto update(Long id, VenueDto dto) {
        Venue venue = getEntity(id);
        String code = dto.getVenueCode().trim().toUpperCase(Locale.ROOT);
        if (venueRepository.existsByVenueCodeIgnoreCaseAndVenueIdNot(code, id)) {
            throw new BusinessConflictException("Venue code '" + code + "' is already used by another venue.");
        }
        List<Session> assignedSessions = sessionRepository.findByVenue_VenueIdOrderByStartDateTimeAsc(id);
        int maxSessionCapacity = assignedSessions.stream()
                .mapToInt(Session::getSessionCapacity)
                .max()
                .orElse(0);
        if (dto.getCapacity() < maxSessionCapacity) {
            throw new BusinessConflictException(
                    "Cannot reduce venue capacity to " + dto.getCapacity()
                            + ". An existing session at this venue requires a capacity of " + maxSessionCapacity + ".");
        }
        applyFields(venue, dto, code);
        return toDto(venueRepository.save(venue));
    }

    public void delete(Long id) {
        Venue venue = getEntity(id);
        long sessionCount = sessionRepository.countByVenue_VenueId(id);
        if (sessionCount > 0) {
            throw new BusinessConflictException(
                    "Cannot delete venue '" + venue.getVenueName() + "' because " + sessionCount
                            + " session(s) are scheduled here. Reassign or remove those sessions first.");
        }
        venueRepository.delete(venue);
    }

    @Transactional(readOnly = true)
    public Venue getEntity(Long id) {
        return venueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found with ID: " + id));
    }

    private void applyFields(Venue venue, VenueDto dto, String normalizedCode) {
        venue.setVenueCode(normalizedCode);
        venue.setVenueName(dto.getVenueName().trim());
        venue.setAddress(dto.getAddress().trim());
        venue.setCity(dto.getCity().trim());
        venue.setCapacity(dto.getCapacity());
        venue.setFacilities(dto.getFacilities() == null ? null : dto.getFacilities().trim());
    }

    public VenueDto toDto(Venue venue) {
        VenueDto dto = new VenueDto();
        dto.setVenueId(venue.getVenueId());
        dto.setVenueCode(venue.getVenueCode());
        dto.setVenueName(venue.getVenueName());
        dto.setAddress(venue.getAddress());
        dto.setCity(venue.getCity());
        dto.setCapacity(venue.getCapacity());
        dto.setFacilities(venue.getFacilities());
        dto.setSessionCount(sessionRepository.countByVenue_VenueId(venue.getVenueId()));
        return dto;
    }
}
