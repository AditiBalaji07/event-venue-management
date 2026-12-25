package com.eventhub.dto;

import java.util.List;
import java.util.Map;

public class DashboardSummaryDto {
    private long totalEvents;
    private long upcomingEventsCount;
    private long ongoingEventsCount;
    private long draftEventsCount;
    private long totalVenues;
    private int totalVenueCapacity;
    private long totalSpeakers;
    private long totalSessions;
    private long totalRegistrations;
    private long activeRegistrations;
    private long confirmedRegistrations;
    private long waitlistedRegistrations;
    private long cancelledRegistrations;
    private int totalScheduledCapacity;
    private Map<String, Long> eventsByStatus;
    private List<EventDto> upcomingEvents;
    private List<SessionDto> upcomingSessions;
    private List<RegistrationDto> recentRegistrations;

    public long getTotalEvents() { return totalEvents; }
    public void setTotalEvents(long totalEvents) { this.totalEvents = totalEvents; }

    public long getUpcomingEventsCount() { return upcomingEventsCount; }
    public void setUpcomingEventsCount(long upcomingEventsCount) { this.upcomingEventsCount = upcomingEventsCount; }

    public long getOngoingEventsCount() { return ongoingEventsCount; }
    public void setOngoingEventsCount(long ongoingEventsCount) { this.ongoingEventsCount = ongoingEventsCount; }

    public long getDraftEventsCount() { return draftEventsCount; }
    public void setDraftEventsCount(long draftEventsCount) { this.draftEventsCount = draftEventsCount; }

    public long getTotalVenues() { return totalVenues; }
    public void setTotalVenues(long totalVenues) { this.totalVenues = totalVenues; }

    public int getTotalVenueCapacity() { return totalVenueCapacity; }
    public void setTotalVenueCapacity(int totalVenueCapacity) { this.totalVenueCapacity = totalVenueCapacity; }

    public long getTotalSpeakers() { return totalSpeakers; }
    public void setTotalSpeakers(long totalSpeakers) { this.totalSpeakers = totalSpeakers; }

    public long getTotalSessions() { return totalSessions; }
    public void setTotalSessions(long totalSessions) { this.totalSessions = totalSessions; }

    public long getTotalRegistrations() { return totalRegistrations; }
    public void setTotalRegistrations(long totalRegistrations) { this.totalRegistrations = totalRegistrations; }

    public long getActiveRegistrations() { return activeRegistrations; }
    public void setActiveRegistrations(long activeRegistrations) { this.activeRegistrations = activeRegistrations; }

    public long getConfirmedRegistrations() { return confirmedRegistrations; }
    public void setConfirmedRegistrations(long confirmedRegistrations) { this.confirmedRegistrations = confirmedRegistrations; }

    public long getWaitlistedRegistrations() { return waitlistedRegistrations; }
    public void setWaitlistedRegistrations(long waitlistedRegistrations) { this.waitlistedRegistrations = waitlistedRegistrations; }

    public long getCancelledRegistrations() { return cancelledRegistrations; }
    public void setCancelledRegistrations(long cancelledRegistrations) { this.cancelledRegistrations = cancelledRegistrations; }

    public int getTotalScheduledCapacity() { return totalScheduledCapacity; }
    public void setTotalScheduledCapacity(int totalScheduledCapacity) { this.totalScheduledCapacity = totalScheduledCapacity; }

    public Map<String, Long> getEventsByStatus() { return eventsByStatus; }
    public void setEventsByStatus(Map<String, Long> eventsByStatus) { this.eventsByStatus = eventsByStatus; }

    public List<EventDto> getUpcomingEvents() { return upcomingEvents; }
    public void setUpcomingEvents(List<EventDto> upcomingEvents) { this.upcomingEvents = upcomingEvents; }

    public List<SessionDto> getUpcomingSessions() { return upcomingSessions; }
    public void setUpcomingSessions(List<SessionDto> upcomingSessions) { this.upcomingSessions = upcomingSessions; }

    public List<RegistrationDto> getRecentRegistrations() { return recentRegistrations; }
    public void setRecentRegistrations(List<RegistrationDto> recentRegistrations) { this.recentRegistrations = recentRegistrations; }
}
