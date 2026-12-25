package com.eventhub.repository;

import com.eventhub.entity.Session;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface SessionRepository extends JpaRepository<Session, Long> {

    List<Session> findAllByOrderByStartDateTimeAsc();
    List<Session> findByEvent_EventIdOrderByStartDateTimeAsc(Long eventId);
    List<Session> findByVenue_VenueIdOrderByStartDateTimeAsc(Long venueId);
    List<Session> findBySpeaker_SpeakerIdOrderByStartDateTimeAsc(Long speakerId);

    long countByEvent_EventId(Long eventId);
    long countByVenue_VenueId(Long venueId);
    long countBySpeaker_SpeakerId(Long speakerId);

    @Query("""
        SELECT s FROM Session s
        WHERE s.venue.venueId = :venueId
          AND (:excludeSessionId IS NULL OR s.sessionId <> :excludeSessionId)
          AND s.startDateTime < :endDateTime
          AND s.endDateTime > :startDateTime
        """)
    List<Session> findVenueOverlaps(
            @Param("venueId") Long venueId,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime,
            @Param("excludeSessionId") Long excludeSessionId);

    @Query("""
        SELECT s FROM Session s
        WHERE s.speaker.speakerId = :speakerId
          AND (:excludeSessionId IS NULL OR s.sessionId <> :excludeSessionId)
          AND s.startDateTime < :endDateTime
          AND s.endDateTime > :startDateTime
        """)
    List<Session> findSpeakerOverlaps(
            @Param("speakerId") Long speakerId,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime,
            @Param("excludeSessionId") Long excludeSessionId);

    @Query("SELECT COALESCE(SUM(s.sessionCapacity), 0) FROM Session s WHERE s.event.eventId = :eventId")
    int sumSessionCapacityByEventId(@Param("eventId") Long eventId);
}
