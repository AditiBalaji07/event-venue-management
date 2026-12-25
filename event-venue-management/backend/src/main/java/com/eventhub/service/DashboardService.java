package com.eventhub.service;

import com.eventhub.dto.DashboardSummaryDto;
import com.eventhub.entity.Event;
import com.eventhub.entity.Venue;
import com.eventhub.enums.EventStatus;
import com.eventhub.enums.RegistrationStatus;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.SessionRepository;
import com.eventhub.repository.SpeakerRepository;
import com.eventhub.repository.VenueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;
    private final SpeakerRepository speakerRepository;
    private final SessionRepository sessionRepository;
    private final RegistrationRepository registrationRepository;
    private final EventService eventService;
    private final SessionService sessionService;
    private final RegistrationService registrationService;

    public DashboardService(EventRepository eventRepository,
                            VenueRepository venueRepository,
                            SpeakerRepository speakerRepository,
                            SessionRepository sessionRepository,
                            RegistrationRepository registrationRepository,
                            EventService eventService,
                            SessionService sessionService,
                            RegistrationService registrationService) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
        this.speakerRepository = speakerRepository;
        this.sessionRepository = sessionRepository;
        this.registrationRepository = registrationRepository;
        this.eventService = eventService;
        this.sessionService = sessionService;
        this.registrationService = registrationService;
    }

    public DashboardSummaryDto getSummary() {
        DashboardSummaryDto summary = new DashboardSummaryDto();
        List<Event> allEvents = eventRepository.findAll();
        List<Venue> allVenues = venueRepository.findAll();
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (EventStatus st : EventStatus.values()) {
            byStatus.put(st.name(), 0L);
        }
        long upcomingCount = 0;
        long ongoingCount = 0;
        long draftCount = 0;

        for (Event e : allEvents) {
            byStatus.merge(e.getEventStatus().name(), 1L, Long::sum);
            if (e.getEventStatus() == EventStatus.ONGOING) ongoingCount++;
            if (e.getEventStatus() == EventStatus.DRAFT) draftCount++;
            if ((e.getEventStatus() == EventStatus.PUBLISHED || e.getEventStatus() == EventStatus.ONGOING)
                    && !e.getEndDate().isBefore(today)) {
                upcomingCount++;
            }
        }

        int totalVenueCap = allVenues.stream().mapToInt(Venue::getCapacity).sum();
        int totalSchedCap = sessionRepository.findAll().stream()
                .mapToInt(s -> s.getSessionCapacity() != null ? s.getSessionCapacity() : 0)
                .sum();

        long confirmed = registrationRepository.countByRegistrationStatus(RegistrationStatus.CONFIRMED);
        long waitlisted = registrationRepository.countByRegistrationStatus(RegistrationStatus.WAITLISTED);
        long cancelled = registrationRepository.countByRegistrationStatus(RegistrationStatus.CANCELLED);

        summary.setTotalEvents(allEvents.size());
        summary.setUpcomingEventsCount(upcomingCount);
        summary.setOngoingEventsCount(ongoingCount);
        summary.setDraftEventsCount(draftCount);
        summary.setTotalVenues(allVenues.size());
        summary.setTotalVenueCapacity(totalVenueCap);
        summary.setTotalSpeakers(speakerRepository.count());
        summary.setTotalSessions(sessionRepository.count());
        summary.setTotalRegistrations(confirmed + waitlisted + cancelled);
        summary.setActiveRegistrations(confirmed + waitlisted);
        summary.setConfirmedRegistrations(confirmed);
        summary.setWaitlistedRegistrations(waitlisted);
        summary.setCancelledRegistrations(cancelled);
        summary.setTotalScheduledCapacity(totalSchedCap);
        summary.setEventsByStatus(byStatus);

        summary.setUpcomingEvents(
                eventRepository.findByEndDateGreaterThanEqualOrderByStartDateAsc(today).stream()
                        .filter(e -> e.getEventStatus() != EventStatus.CANCELLED)
                        .limit(5)
                        .map(eventService::toDto)
                        .toList()
        );

        summary.setUpcomingSessions(
                sessionRepository.findAllByOrderByStartDateTimeAsc().stream()
                        .filter(s -> !s.getEndDateTime().isBefore(now))
                        .limit(6)
                        .map(sessionService::toDto)
                        .toList()
        );

        summary.setRecentRegistrations(
                registrationRepository.findAllByOrderByRegistrationDateDescRegistrationIdDesc().stream()
                        .limit(6)
                        .map(registrationService::toDto)
                        .toList()
        );

        return summary;
    }
}
