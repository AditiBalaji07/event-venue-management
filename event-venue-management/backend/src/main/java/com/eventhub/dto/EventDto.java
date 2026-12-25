package com.eventhub.dto;

import com.eventhub.enums.EventStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class EventDto {
    private Long eventId;

    @NotBlank(message = "Event code is required")
    @Size(min = 3, max = 30, message = "Event code must be between 3 and 30 characters")
    private String eventCode;

    @NotBlank(message = "Event name is required")
    @Size(min = 3, max = 180, message = "Event name must be between 3 and 180 characters")
    private String eventName;

    @NotBlank(message = "Event type is required")
    @Size(max = 40, message = "Event type must not exceed 40 characters")
    private String eventType;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @NotNull(message = "End date is required")
    private LocalDate endDate;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @NotNull(message = "Event status is required")
    private EventStatus eventStatus;

    private long sessionCount;
    private int totalSessionCapacity;
    private long activeRegistrationCount;
    private long confirmedCount;
    private long waitlistedCount;
    private long cancelledCount;
    private int remainingCapacity;

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public String getEventCode() { return eventCode; }
    public void setEventCode(String eventCode) { this.eventCode = eventCode; }

    public String getEventName() { return eventName; }
    public void setEventName(String eventName) { this.eventName = eventName; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public EventStatus getEventStatus() { return eventStatus; }
    public void setEventStatus(EventStatus eventStatus) { this.eventStatus = eventStatus; }

    public long getSessionCount() { return sessionCount; }
    public void setSessionCount(long sessionCount) { this.sessionCount = sessionCount; }

    public int getTotalSessionCapacity() { return totalSessionCapacity; }
    public void setTotalSessionCapacity(int totalSessionCapacity) { this.totalSessionCapacity = totalSessionCapacity; }

    public long getActiveRegistrationCount() { return activeRegistrationCount; }
    public void setActiveRegistrationCount(long activeRegistrationCount) { this.activeRegistrationCount = activeRegistrationCount; }

    public long getConfirmedCount() { return confirmedCount; }
    public void setConfirmedCount(long confirmedCount) { this.confirmedCount = confirmedCount; }

    public long getWaitlistedCount() { return waitlistedCount; }
    public void setWaitlistedCount(long waitlistedCount) { this.waitlistedCount = waitlistedCount; }

    public long getCancelledCount() { return cancelledCount; }
    public void setCancelledCount(long cancelledCount) { this.cancelledCount = cancelledCount; }

    public int getRemainingCapacity() { return remainingCapacity; }
    public void setRemainingCapacity(int remainingCapacity) { this.remainingCapacity = remainingCapacity; }
}
