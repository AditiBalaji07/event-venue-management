package com.eventhub.dto;

import com.eventhub.enums.RegistrationStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class RegistrationDto {
    private Long registrationId;

    @NotNull(message = "Event is required")
    private Long eventId;
    private String eventCode;
    private String eventName;
    private String eventStatus;

    @NotBlank(message = "Attendee name is required")
    @Size(min = 2, max = 150, message = "Attendee name must be between 2 and 150 characters")
    private String attendeeName;

    @NotBlank(message = "Attendee email is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 180, message = "Email must not exceed 180 characters")
    private String attendeeEmail;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[+0-9][0-9\\s\\-()]{6,22}$", message = "Phone number must contain valid digits and formatting")
    private String phone;

    private LocalDate registrationDate;

    private RegistrationStatus registrationStatus;

    @Size(max = 300, message = "Session selection must not exceed 300 characters")
    private String sessionSelection;

    public Long getRegistrationId() { return registrationId; }
    public void setRegistrationId(Long registrationId) { this.registrationId = registrationId; }

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public String getEventCode() { return eventCode; }
    public void setEventCode(String eventCode) { this.eventCode = eventCode; }

    public String getEventName() { return eventName; }
    public void setEventName(String eventName) { this.eventName = eventName; }

    public String getEventStatus() { return eventStatus; }
    public void setEventStatus(String eventStatus) { this.eventStatus = eventStatus; }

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
