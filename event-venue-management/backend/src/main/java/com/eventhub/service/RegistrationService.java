package com.eventhub.service;

import com.eventhub.dto.RegistrationDto;
import com.eventhub.entity.Event;
import com.eventhub.entity.Registration;
import com.eventhub.enums.EventStatus;
import com.eventhub.enums.RegistrationStatus;
import com.eventhub.exception.BusinessConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.SessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventService eventService;
    private final SessionRepository sessionRepository;

    public RegistrationService(RegistrationRepository registrationRepository,
                               EventService eventService,
                               SessionRepository sessionRepository) {
        this.registrationRepository = registrationRepository;
        this.eventService = eventService;
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public List<RegistrationDto> findAll(Long eventId, RegistrationStatus status, String search) {
        List<Registration> registrations = eventId != null
                ? registrationRepository.findByEvent_EventIdOrderByRegistrationDateDescRegistrationIdDesc(eventId)
                : registrationRepository.findAllByOrderByRegistrationDateDescRegistrationIdDesc();

        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return registrations.stream()
                .filter(r -> status == null || r.getRegistrationStatus() == status)
                .filter(r -> query.isEmpty()
                        || r.getAttendeeName().toLowerCase(Locale.ROOT).contains(query)
                        || r.getAttendeeEmail().toLowerCase(Locale.ROOT).contains(query)
                        || r.getEvent().getEventName().toLowerCase(Locale.ROOT).contains(query)
                        || r.getEvent().getEventCode().toLowerCase(Locale.ROOT).contains(query)
                        || (r.getSessionSelection() != null && r.getSessionSelection().toLowerCase(Locale.ROOT).contains(query)))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public RegistrationDto findById(Long id) {
        return toDto(getEntity(id));
    }

    public RegistrationDto create(RegistrationDto dto) {
        Event event = eventService.getEntity(dto.getEventId());
        RegistrationStatus status = dto.getRegistrationStatus() == null
                ? RegistrationStatus.CONFIRMED
                : dto.getRegistrationStatus();
        String email = dto.getAttendeeEmail().trim().toLowerCase(Locale.ROOT);

        if (status != RegistrationStatus.CANCELLED) {
            if (event.getEventStatus() == EventStatus.CANCELLED || event.getEventStatus() == EventStatus.COMPLETED) {
                throw new BusinessConflictException(
                        "Cannot register attendees for an event with status " + event.getEventStatus() + ".");
            }
            if (registrationRepository.existsByEvent_EventIdAndAttendeeEmailIgnoreCaseAndRegistrationStatusNot(
                    event.getEventId(), email, RegistrationStatus.CANCELLED)) {
                throw new BusinessConflictException(
                        "An active registration already exists for '" + email + "' in event '" + event.getEventName() + "'.");
            }
            enforceCapacity(event, null);
        }

        Registration reg = new Registration();
        reg.setEvent(event);
        reg.setAttendeeName(dto.getAttendeeName().trim());
        reg.setAttendeeEmail(email);
        reg.setPhone(dto.getPhone().trim());
        reg.setRegistrationDate(dto.getRegistrationDate() != null ? dto.getRegistrationDate() : LocalDate.now());
        reg.setRegistrationStatus(status);
        reg.setSessionSelection(dto.getSessionSelection() == null ? null : dto.getSessionSelection().trim());
        return toDto(registrationRepository.save(reg));
    }

    public RegistrationDto update(Long id, RegistrationDto dto) {
        Registration reg = getEntity(id);
        Event event = eventService.getEntity(dto.getEventId());
        RegistrationStatus newStatus = dto.getRegistrationStatus() != null
                ? dto.getRegistrationStatus()
                : reg.getRegistrationStatus();
        String email = dto.getAttendeeEmail().trim().toLowerCase(Locale.ROOT);

        if (newStatus != RegistrationStatus.CANCELLED) {
            if (registrationRepository.existsByEvent_EventIdAndAttendeeEmailIgnoreCaseAndRegistrationStatusNotAndRegistrationIdNot(
                    event.getEventId(), email, RegistrationStatus.CANCELLED, id)) {
                throw new BusinessConflictException(
                        "Another active registration already exists for '" + email + "' in event '" + event.getEventName() + "'.");
            }
            boolean transitioningToActive = reg.getRegistrationStatus() == RegistrationStatus.CANCELLED
                    || !reg.getEvent().getEventId().equals(event.getEventId());
            if (transitioningToActive) {
                if (event.getEventStatus() == EventStatus.CANCELLED || event.getEventStatus() == EventStatus.COMPLETED) {
                    throw new BusinessConflictException(
                            "Cannot activate registration for an event with status " + event.getEventStatus() + ".");
                }
                enforceCapacity(event, id);
            }
        }

        reg.setEvent(event);
        reg.setAttendeeName(dto.getAttendeeName().trim());
        reg.setAttendeeEmail(email);
        reg.setPhone(dto.getPhone().trim());
        reg.setRegistrationDate(dto.getRegistrationDate() != null ? dto.getRegistrationDate() : reg.getRegistrationDate());
        reg.setRegistrationStatus(newStatus);
        reg.setSessionSelection(dto.getSessionSelection() == null ? null : dto.getSessionSelection().trim());
        return toDto(registrationRepository.save(reg));
    }

    public RegistrationDto updateStatus(Long id, RegistrationStatus newStatus) {
        Registration reg = getEntity(id);
        if (newStatus != RegistrationStatus.CANCELLED && reg.getRegistrationStatus() == RegistrationStatus.CANCELLED) {
            Event event = reg.getEvent();
            if (event.getEventStatus() == EventStatus.CANCELLED || event.getEventStatus() == EventStatus.COMPLETED) {
                throw new BusinessConflictException(
                        "Cannot reactivate registration for an event with status " + event.getEventStatus() + ".");
            }
            if (registrationRepository.existsByEvent_EventIdAndAttendeeEmailIgnoreCaseAndRegistrationStatusNotAndRegistrationIdNot(
                    event.getEventId(), reg.getAttendeeEmail(), RegistrationStatus.CANCELLED, id)) {
                throw new BusinessConflictException(
                        "Another active registration already exists for '" + reg.getAttendeeEmail() + "'.");
            }
            enforceCapacity(event, id);
        }
        reg.setRegistrationStatus(newStatus);
        return toDto(registrationRepository.save(reg));
    }

    public void delete(Long id) {
        Registration reg = getEntity(id);
        registrationRepository.delete(reg);
    }

    private void enforceCapacity(Event event, Long excludeRegistrationId) {
        int totalCap = sessionRepository.sumSessionCapacityByEventId(event.getEventId());
        if (totalCap <= 0) {
            return; // No sessions scheduled yet; allow registration until session capacity is configured
        }
        long activeCount = registrationRepository.countByEvent_EventIdAndRegistrationStatusNot(
                event.getEventId(), RegistrationStatus.CANCELLED);
        if (excludeRegistrationId != null) {
            Registration existing = getEntity(excludeRegistrationId);
            if (existing.getEvent().getEventId().equals(event.getEventId())
                    && existing.getRegistrationStatus() != RegistrationStatus.CANCELLED) {
                activeCount--;
            }
        }
        if (activeCount >= totalCap) {
            throw new BusinessConflictException(
                    "Event capacity reached: '" + event.getEventName() + "' already has "
                            + activeCount + "/" + totalCap + " active registrations.");
        }
    }

    @Transactional(readOnly = true)
    public Registration getEntity(Long id) {
        return registrationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found with ID: " + id));
    }

    public RegistrationDto toDto(Registration r) {
        RegistrationDto dto = new RegistrationDto();
        dto.setRegistrationId(r.getRegistrationId());
        dto.setEventId(r.getEvent().getEventId());
        dto.setEventCode(r.getEvent().getEventCode());
        dto.setEventName(r.getEvent().getEventName());
        dto.setEventStatus(r.getEvent().getEventStatus().name());
        dto.setAttendeeName(r.getAttendeeName());
        dto.setAttendeeEmail(r.getAttendeeEmail());
        dto.setPhone(r.getPhone());
        dto.setRegistrationDate(r.getRegistrationDate());
        dto.setRegistrationStatus(r.getRegistrationStatus());
        dto.setSessionSelection(r.getSessionSelection());
        return dto;
    }
}
