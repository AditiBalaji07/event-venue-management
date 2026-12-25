package com.eventhub.repository;

import com.eventhub.entity.Event;
import com.eventhub.enums.EventStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {
    boolean existsByEventCodeIgnoreCase(String eventCode);
    boolean existsByEventCodeIgnoreCaseAndEventIdNot(String eventCode, Long eventId);
    List<Event> findByEventStatusOrderByStartDateAsc(EventStatus status);
    List<Event> findByEndDateGreaterThanEqualOrderByStartDateAsc(LocalDate date);
    List<Event> findAllByOrderByStartDateDesc();
}
