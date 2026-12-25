package com.eventhub.service;

import com.eventhub.dto.SessionDto;
import com.eventhub.entity.Event;
import com.eventhub.entity.Session;
import com.eventhub.entity.Speaker;
import com.eventhub.entity.Venue;
import com.eventhub.enums.EventStatus;
import com.eventhub.enums.RegistrationStatus;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.BusinessConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.SessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class SessionService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final SessionRepository sessionRepository;
    private final EventService eventService;
    private final VenueService venueService;
    private final SpeakerService speakerService;
    private final RegistrationRepository registrationRepository;

    public SessionService(SessionRepository sessionRepository,
                          EventService eventService,
                          VenueService venueService,
                          SpeakerService speakerService,
                          RegistrationRepository registrationRepository) {
        this.sessionRepository = sessionRepository;
        this.eventService = eventService;
        this.venueService = venueService;
        this.speakerService = speakerService;
        this.registrationRepository = registrationRepository;
    }

    @Transactional(readOnly = true)
    public List<SessionDto> findAll(Long eventId, Long venueId, Long speakerId, String search) {
        List<Session> sessions;
        if (eventId != null) {
            sessions = sessionRepository.findByEvent_EventIdOrderByStartDateTimeAsc(eventId);
        } else if (venueId != null) {
            sessions = sessionRepository.findByVenue_VenueIdOrderByStartDateTimeAsc(venueId);
        } else if (speakerId != null) {
            sessions = sessionRepository.findBySpeaker_SpeakerIdOrderByStartDateTimeAsc(speakerId);
        } else {
            sessions = sessionRepository.findAllByOrderByStartDateTimeAsc();
        }
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return sessions.stream()
                .filter(s -> eventId == null || s.getEvent().getEventId().equals(eventId))
                .filter(s -> venueId == null || s.getVenue().getVenueId().equals(venueId))
                .filter(s -> speakerId == null || s.getSpeaker().getSpeakerId().equals(speakerId))
                .filter(s -> query.isEmpty()
                        || s.getSessionTitle().toLowerCase(Locale.ROOT).contains(query)
                        || s.getEvent().getEventName().toLowerCase(Locale.ROOT).contains(query)
                        || s.getVenue().getVenueName().toLowerCase(Locale.ROOT).contains(query)
                        || s.getSpeaker().getSpeakerName().toLowerCase(Locale.ROOT).contains(query))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionDto findById(Long id) {
        return toDto(getEntity(id));
    }

    public SessionDto create(SessionDto dto) {
        Event event = eventService.getEntity(dto.getEventId());
        Venue venue = venueService.getEntity(dto.getVenueId());
        Speaker speaker = speakerService.getEntity(dto.getSpeakerId());

        if (event.getEventStatus() == EventStatus.CANCELLED) {
            throw new BusinessConflictException("Cannot schedule sessions for a CANCELLED event.");
        }

        validateSessionRules(event, venue, speaker, dto.getStartDateTime(), dto.getEndDateTime(), dto.getSessionCapacity(), null);

        Session session = new Session();
        session.setEvent(event);
        session.setVenue(venue);
        session.setSpeaker(speaker);
        session.setSessionTitle(dto.getSessionTitle().trim());
        session.setStartDateTime(dto.getStartDateTime());
        session.setEndDateTime(dto.getEndDateTime());
        session.setSessionCapacity(dto.getSessionCapacity());
        return toDto(sessionRepository.save(session));
    }

    public SessionDto update(Long id, SessionDto dto) {
        Session session = getEntity(id);
        Event event = eventService.getEntity(dto.getEventId());
        Venue venue = venueService.getEntity(dto.getVenueId());
        Speaker speaker = speakerService.getEntity(dto.getSpeakerId());

        validateSessionRules(event, venue, speaker, dto.getStartDateTime(), dto.getEndDateTime(), dto.getSessionCapacity(), id);

        // Guard against shrinking aggregate capacity below existing active registrations
        if (session.getEvent().getEventId().equals(event.getEventId())) {
            int currentTotal = sessionRepository.sumSessionCapacityByEventId(event.getEventId());
            int newTotal = currentTotal - session.getSessionCapacity() + dto.getSessionCapacity();
            long activeRegs = registrationRepository.countByEvent_EventIdAndRegistrationStatusNot(
                    event.getEventId(), RegistrationStatus.CANCELLED);
            if (newTotal < activeRegs) {
                throw new BusinessConflictException(
                        "Cannot reduce session capacity to " + dto.getSessionCapacity()
                                + ". Total event capacity (" + newTotal + ") would fall below "
                                + activeRegs + " active registration(s).");
            }
        }

        session.setEvent(event);
        session.setVenue(venue);
        session.setSpeaker(speaker);
        session.setSessionTitle(dto.getSessionTitle().trim());
        session.setStartDateTime(dto.getStartDateTime());
        session.setEndDateTime(dto.getEndDateTime());
        session.setSessionCapacity(dto.getSessionCapacity());
        return toDto(sessionRepository.save(session));
    }

    public void delete(Long id) {
        Session session = getEntity(id);
        Long eventId = session.getEvent().getEventId();
        long remainingSessions = sessionRepository.countByEvent_EventId(eventId) - 1;
        if (remainingSessions > 0) {
            int newTotalCap = sessionRepository.sumSessionCapacityByEventId(eventId) - session.getSessionCapacity();
            long activeRegs = registrationRepository.countByEvent_EventIdAndRegistrationStatusNot(
                    eventId, RegistrationStatus.CANCELLED);
            if (newTotalCap < activeRegs) {
                throw new BusinessConflictException(
                        "Cannot delete session '" + session.getSessionTitle()
                                + "'. Remaining event capacity (" + newTotalCap
                                + ") would be less than " + activeRegs + " active registration(s).");
            }
        }
        sessionRepository.delete(session);
    }

    @Transactional(readOnly = true)
    public Session getEntity(Long id) {
        return sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with ID: " + id));
    }

    private void validateSessionRules(Event event,
                                      Venue venue,
                                      Speaker speaker,
                                      LocalDateTime start,
                                      LocalDateTime end,
                                      Integer capacity,
                                      Long excludeSessionId) {
        if (!end.isAfter(start)) {
            throw new BadRequestException("Session end date/time must be after start date/time.");
        }

        LocalDate startDate = start.toLocalDate();
        LocalDate endDate = end.toLocalDate();
        if (startDate.isBefore(event.getStartDate()) || endDate.isAfter(event.getEndDate())) {
            throw new BadRequestException(
                    "Session dates (" + startDate + " to " + endDate + ") must fall within the event's date range ("
                            + event.getStartDate() + " to " + event.getEndDate() + ").");
        }

        if (capacity > venue.getCapacity()) {
            throw new BadRequestException(
                    "Session capacity (" + capacity + ") exceeds the selected venue's maximum capacity ("
                            + venue.getCapacity() + " at " + venue.getVenueName() + ").");
        }

        List<Session> venueOverlaps = sessionRepository.findVenueOverlaps(
                venue.getVenueId(), start, end, excludeSessionId);
        if (!venueOverlaps.isEmpty()) {
            Session conflict = venueOverlaps.get(0);
            throw new BusinessConflictException(
                    "Venue schedule conflict: '" + venue.getVenueName() + "' is already booked for '"
                            + conflict.getSessionTitle() + "' (" + conflict.getStartDateTime().format(FMT)
                            + " to " + conflict.getEndDateTime().format(FMT) + ").");
        }

        List<Session> speakerOverlaps = sessionRepository.findSpeakerOverlaps(
                speaker.getSpeakerId(), start, end, excludeSessionId);
        if (!speakerOverlaps.isEmpty()) {
            Session conflict = speakerOverlaps.get(0);
            throw new BusinessConflictException(
                    "Speaker schedule conflict: " + speaker.getSpeakerName() + " is already assigned to '"
                            + conflict.getSessionTitle() + "' (" + conflict.getStartDateTime().format(FMT)
                            + " to " + conflict.getEndDateTime().format(FMT) + ").");
        }
    }

    public SessionDto toDto(Session s) {
        SessionDto dto = new SessionDto();
        dto.setSessionId(s.getSessionId());
        dto.setEventId(s.getEvent().getEventId());
        dto.setEventCode(s.getEvent().getEventCode());
        dto.setEventName(s.getEvent().getEventName());
        dto.setEventStatus(s.getEvent().getEventStatus().name());
        dto.setVenueId(s.getVenue().getVenueId());
        dto.setVenueCode(s.getVenue().getVenueCode());
        dto.setVenueName(s.getVenue().getVenueName());
        dto.setVenueCity(s.getVenue().getCity());
        dto.setVenueCapacity(s.getVenue().getCapacity());
        dto.setSpeakerId(s.getSpeaker().getSpeakerId());
        dto.setSpeakerName(s.getSpeaker().getSpeakerName());
        dto.setSpeakerOrganisation(s.getSpeaker().getOrganisation());
        dto.setSessionTitle(s.getSessionTitle());
        dto.setStartDateTime(s.getStartDateTime());
        dto.setEndDateTime(s.getEndDateTime());
        dto.setSessionCapacity(s.getSessionCapacity());
        return dto;
    }
}
