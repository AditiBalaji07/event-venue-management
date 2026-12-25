package com.eventhub.controller;

import com.eventhub.dto.SessionDto;
import com.eventhub.service.SessionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping
    public ResponseEntity<List<SessionDto>> getAll(
            @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) Long venueId,
            @RequestParam(required = false) Long speakerId,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(sessionService.findAll(eventId, venueId, speakerId, search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SessionDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.findById(id));
    }

    @PostMapping
    public ResponseEntity<SessionDto> create(@Valid @RequestBody SessionDto dto) {
        SessionDto created = sessionService.create(dto);
        return ResponseEntity.created(URI.create("/api/sessions/" + created.getSessionId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SessionDto> update(@PathVariable Long id, @Valid @RequestBody SessionDto dto) {
        return ResponseEntity.ok(sessionService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        sessionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
