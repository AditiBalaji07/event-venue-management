package com.eventhub.controller;

import com.eventhub.dto.VenueDto;
import com.eventhub.service.VenueService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/venues")
public class VenueController {

    private final VenueService venueService;

    public VenueController(VenueService venueService) {
        this.venueService = venueService;
    }

    @GetMapping
    public ResponseEntity<List<VenueDto>> getAll(@RequestParam(required = false) String search) {
        return ResponseEntity.ok(venueService.findAll(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<VenueDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(venueService.findById(id));
    }

    @PostMapping
    public ResponseEntity<VenueDto> create(@Valid @RequestBody VenueDto dto) {
        VenueDto created = venueService.create(dto);
        return ResponseEntity.created(URI.create("/api/venues/" + created.getVenueId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<VenueDto> update(@PathVariable Long id, @Valid @RequestBody VenueDto dto) {
        return ResponseEntity.ok(venueService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        venueService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
