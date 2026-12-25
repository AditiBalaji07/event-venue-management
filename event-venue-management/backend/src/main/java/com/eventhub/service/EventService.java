package com.eventhub.service;

import com.eventhub.dto.EventDto;
import com.eventhub.entity.Event;
import com.eventhub.entity.Session;
import com.eventhub.enums.EventStatus;
import com.eventhub.enums.RegistrationStatus;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.BusinessConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.SessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class EventService {

    private final EventRepository eventRepository;
    private final SessionRepository sessionRepository;
    private final RegistrationRepository registrationRepository;

    public EventService(EventRepository eventRepository,
                        SessionRepository sessionRepository,
                        RegistrationRepository registrationRepository) {
        this.eventRepository = eventRepository;
        this.sessionRepository = sessionRepository;
        this.registrationRepository = registrationRepository;
    }

    @Transactional(readOnly = true)
    public List<EventDto> findAll(String search, EventStatus status) {
        List<Event> events = eventRepository.findAllByOrderByStartDateDesc();
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return events.stream()
                .filter(e -> status == null || e.getEventStatus() == status)
                .filter(e -> query.isEmpty()
                        || e.getEventCode().toLowerCase(Locale.ROOT).contains(query)
                        || e.getEventName().toLowerCase(Locale.ROOT).contains(query)
                        || e.getEventType().toLowerCase(Locale.ROOT).contains(query)
                        || (e.getDescription() != null && e.getDescription().toLowerCase(Locale.ROOT).contains(query)))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventDto findById(Long id) {
        return toDto(getEntity(id));
    }

    public EventDto create(EventDto dto) {
        String code = dto.getEventCode().trim().toUpperCase(Locale.ROOT);
        if (eventRepository.existsByEventCodeIgnoreCase(code)) {
            throw new BusinessConflictException("Event code '" + code + "' already exists.");
        }
        validateDates(dto.getStartDate(), dto.getEndDate());
        Event event = new Event();
        applyFields(event, dto, code);
        return toDto(eventRepository.save(event));
    }

    public EventDto update(Long id, EventDto dto) {
        Event event = getEntity(id);
        String code = dto.getEventCode().trim().toUpperCase(Locale.ROOT);
        if (eventRepository.existsByEventCodeIgnoreCaseAndEventIdNot(code, id)) {
            throw new BusinessConflictException("Event code '" + code + "' is already used by another event.");
        }
        validateDates(dto.getStartDate(), dto.getEndDate());

        // Enforce session date boundary rule when updating event dates
        List<Session> existingSessions = sessionRepository.findByEvent_EventIdOrderByStartDateTimeAsc(id);
        for (Session s : existingSessions) {
            LocalDate sessionStart = s.getStartDateTime().toLocalDate();
            LocalDate sessionEnd = s.getEndDateTime().toLocalDate();
            if (sessionStart.isBefore(dto.getStartDate()) || sessionEnd.isAfter(dto.getEndDate())) {
                throw new BusinessConflictException(
                        "Cannot update event dates to " + dto.getStartDate() + " – " + dto.getEndDate()
                                + ". Session '" + s.getSessionTitle() + "' is scheduled on "
                                + sessionStart + " to " + sessionEnd + ", which falls outside the new event dates.");
            }
        }

        applyFields(event, dto, code);
        return toDto(eventRepository.save(event));
    }

    public EventDto updateStatus(Long id, EventStatus newStatus) {
        Event event = getEntity(id);
        event.setEventStatus(newStatus);
        return toDto(eventRepository.save(event));
    }

    public void delete(Long id) {
        Event event = getEntity(id);
        long sessionCount = sessionRepository.countByEvent_EventId(id);
        long regCount = registrationRepository.countByEvent_EventId(id);
        if (sessionCount > 0 || regCount > 0) {
            throw new BusinessConflictException(
                    "Cannot delete event '" + event.getEventName() + "' because it has "
                            + sessionCount + " session(s) and " + regCount
                            + " registration(s). Mark the event as CANCELLED instead or remove dependent records first.");
        }
        eventRepository.delete(event);
    }

    @Transactional(readOnly = true)
    public Event getEntity(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with ID: " + id));
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new BadRequestException("End date cannot be earlier than start date.");
        }
    }

    private void applyFields(Event event, EventDto dto, String normalizedCode) {
        event.setEventCode(normalizedCode);
        event.setEventName(dto.getEventName().trim());
        event.setEventType(dto.getEventType().trim().toUpperCase(Locale.ROOT));
        event.setStartDate(dto.getStartDate());
        event.setEndDate(dto.getEndDate());
        event.setDescription(dto.getDescription() == null ? null : dto.getDescription().trim());
        event.setEventStatus(dto.getEventStatus());
    }

    public EventDto toDto(Event event) {
        EventDto dto = new EventDto();
        dto.setEventId(event.getEventId());
        dto.setEventCode(event.getEventCode());
        dto.setEventName(event.getEventName());
        dto.setEventType(event.getEventType());
        dto.setStartDate(event.getStartDate());
        dto.setEndDate(event.getEndDate());
        dto.setDescription(event.getDescription());
        dto.setEventStatus(event.getEventStatus());

        long sessionCount = sessionRepository.countByEvent_EventId(event.getEventId());
        int totalCap = sessionRepository.sumSessionCapacityByEventId(event.getEventId());
        long confirmed = registrationRepository.countByEvent_EventIdAndRegistrationStatus(event.getEventId(), RegistrationStatus.CONFIRMED);
        long waitlisted = registrationRepository.countByEvent_EventIdAndRegistrationStatus(event.getEventId(), RegistrationStatus.WAITLISTED);
        long cancelled = registrationRepository.countByEvent_EventIdAndRegistrationStatus(event.getEventId(), RegistrationStatus.CANCELLED);
        long active = confirmed + waitlisted;

        dto.setSessionCount(sessionCount);
        dto.setTotalSessionCapacity(totalCap);
        dto.setConfirmedCount(confirmed);
        dto.setWaitlistedCount(waitlisted);
        dto.setCancelledCount(cancelled);
        dto.setActiveRegistrationCount(active);
        dto.setRemainingCapacity(Math.max(0, totalCap - (int) active));
        return dto;
    }
}
