package com.eventhub.entity;

import com.eventhub.enums.RegistrationStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

@Entity
@Table(name = "registrations")
public class Registration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "registration_id")
    private Long registrationId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "event_id", nullable = false, foreignKey = @ForeignKey(name = "fk_registrations_event"))
    private Event event;

    @NotBlank(message = "Attendee name is required")
    @Size(max = 150, message = "Attendee name must not exceed 150 characters")
    @Column(name = "attendee_name", nullable = false, length = 150)
    private String attendeeName;

    @NotBlank(message = "Attendee email is required")
    @Email(message = "Attendee email must be valid")
    @Size(max = 180, message = "Attendee email must not exceed 180 characters")
    @Column(name = "attendee_email", nullable = false, length = 180)
    private String attendeeEmail;

    @NotBlank(message = "Phone number is required")
    @Size(max = 25, message = "Phone number must not exceed 25 characters")
    @Column(name = "phone", nullable = false, length = 25)
    private String phone;

    @NotNull(message = "Registration date is required")
    @Column(name = "registration_date", nullable = false)
    private LocalDate registrationDate;

    @NotNull(message = "Registration status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "registration_status", nullable = false, length = 30)
    private RegistrationStatus registrationStatus = RegistrationStatus.CONFIRMED;

    @Size(max = 300, message = "Session selection must not exceed 300 characters")
    @Column(name = "session_selection", length = 300)
    private String sessionSelection;

    public Registration() {}

    public Long getRegistrationId() { return registrationId; }
    public void setRegistrationId(Long registrationId) { this.registrationId = registrationId; }

    public Event getEvent() { return event; }
    public void setEvent(Event event) { this.event = event; }

    public String getAttendeeName() { return attendeeName; }
    public void setAttendeeName(String attendeeName) { this.attendeeName = attendeeName; }

    public String getAttendeeEmail() { return attendeeEmail; }
    public void setAttendeeEmail(String attendeeEmail) { this.attendeeEmail = attendeeEmail; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public LocalDate getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(LocalDate registrationDate) { this.registrationDate = registrationDate; }

    public RegistrationStatus getRegistrationStatus() { return registrationStatus; }
    public void setRegistrationStatus(RegistrationStatus registrationStatus) { this.registrationStatus = registrationStatus; }

    public String getSessionSelection() { return sessionSelection; }
    public void setSessionSelection(String sessionSelection) { this.sessionSelection = sessionSelection; }
}
