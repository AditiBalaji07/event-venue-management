package com.eventhub.controller;

import com.eventhub.dto.EventDto;
import com.eventhub.enums.EventStatus;
import com.eventhub.service.EventService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public ResponseEntity<List<EventDto>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) EventStatus status) {
        return ResponseEntity.ok(eventService.findAll(search, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.findById(id));
    }

    @PostMapping
    public ResponseEntity<EventDto> create(@Valid @RequestBody EventDto dto) {
        EventDto created = eventService.create(dto);
        return ResponseEntity.created(URI.create("/api/events/" + created.getEventId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EventDto> update(@PathVariable Long id, @Valid @RequestBody EventDto dto) {
        return ResponseEntity.ok(eventService.update(id, dto));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<EventDto> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String statusValue = payload.get("eventStatus");
        EventStatus status = EventStatus.valueOf(statusValue.trim().toUpperCase());
        return ResponseEntity.ok(eventService.updateStatus(id, status));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        eventService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
