package com.eventhub.controller;

import com.eventhub.dto.SpeakerDto;
import com.eventhub.service.SpeakerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/speakers")
public class SpeakerController {

    private final SpeakerService speakerService;

    public SpeakerController(SpeakerService speakerService) {
        this.speakerService = speakerService;
    }

    @GetMapping
    public ResponseEntity<List<SpeakerDto>> getAll(@RequestParam(required = false) String search) {
        return ResponseEntity.ok(speakerService.findAll(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SpeakerDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(speakerService.findById(id));
    }

    @PostMapping
    public ResponseEntity<SpeakerDto> create(@Valid @RequestBody SpeakerDto dto) {
        SpeakerDto created = speakerService.create(dto);
        return ResponseEntity.created(URI.create("/api/speakers/" + created.getSpeakerId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SpeakerDto> update(@PathVariable Long id, @Valid @RequestBody SpeakerDto dto) {
        return ResponseEntity.ok(speakerService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        speakerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
