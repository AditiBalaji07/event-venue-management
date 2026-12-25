package com.eventhub.repository;

import com.eventhub.entity.Registration;
import com.eventhub.enums.RegistrationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    List<Registration> findAllByOrderByRegistrationDateDescRegistrationIdDesc();
    List<Registration> findByEvent_EventIdOrderByRegistrationDateDescRegistrationIdDesc(Long eventId);
    List<Registration> findByRegistrationStatusOrderByRegistrationDateDesc(RegistrationStatus status);

    long countByEvent_EventId(Long eventId);
    long countByEvent_EventIdAndRegistrationStatus(Long eventId, RegistrationStatus status);
    long countByEvent_EventIdAndRegistrationStatusNot(Long eventId, RegistrationStatus excludedStatus);
    long countByRegistrationStatus(RegistrationStatus status);
    long countByRegistrationStatusNot(RegistrationStatus excludedStatus);

    boolean existsByEvent_EventIdAndAttendeeEmailIgnoreCaseAndRegistrationStatusNot(
            Long eventId, String attendeeEmail, RegistrationStatus excludedStatus);

    boolean existsByEvent_EventIdAndAttendeeEmailIgnoreCaseAndRegistrationStatusNotAndRegistrationIdNot(
            Long eventId, String attendeeEmail, RegistrationStatus excludedStatus, Long registrationId);
}
