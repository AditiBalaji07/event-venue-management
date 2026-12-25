package com.eventhub.controller;

import com.eventhub.dto.RegistrationDto;
import com.eventhub.enums.RegistrationStatus;
import com.eventhub.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping
    public ResponseEntity<List<RegistrationDto>> getAll(
            @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) RegistrationStatus status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(registrationService.findAll(eventId, status, search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RegistrationDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(registrationService.findById(id));
    }

    @PostMapping
    public ResponseEntity<RegistrationDto> create(@Valid @RequestBody RegistrationDto dto) {
        RegistrationDto created = registrationService.create(dto);
        return ResponseEntity.created(URI.create("/api/registrations/" + created.getRegistrationId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<RegistrationDto> update(@PathVariable Long id, @Valid @RequestBody RegistrationDto dto) {
        return ResponseEntity.ok(registrationService.update(id, dto));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<RegistrationDto> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String statusValue = payload.get("registrationStatus");
        RegistrationStatus status = RegistrationStatus.valueOf(statusValue.trim().toUpperCase());
        return ResponseEntity.ok(registrationService.updateStatus(id, status));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        registrationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
