package com.eventhub.service;

import com.eventhub.dto.SpeakerDto;
import com.eventhub.entity.Speaker;
import com.eventhub.exception.BusinessConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.SessionRepository;
import com.eventhub.repository.SpeakerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class SpeakerService {

    private final SpeakerRepository speakerRepository;
    private final SessionRepository sessionRepository;

    public SpeakerService(SpeakerRepository speakerRepository, SessionRepository sessionRepository) {
        this.speakerRepository = speakerRepository;
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public List<SpeakerDto> findAll(String search) {
        List<Speaker> speakers = speakerRepository.findAll();
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return speakers.stream()
                .filter(s -> query.isEmpty()
                        || s.getSpeakerName().toLowerCase(Locale.ROOT).contains(query)
                        || s.getOrganisation().toLowerCase(Locale.ROOT).contains(query)
                        || s.getEmail().toLowerCase(Locale.ROOT).contains(query)
                        || s.getExpertise().toLowerCase(Locale.ROOT).contains(query))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public SpeakerDto findById(Long id) {
        return toDto(getEntity(id));
    }

    public SpeakerDto create(SpeakerDto dto) {
        String email = dto.getEmail().trim().toLowerCase(Locale.ROOT);
        if (speakerRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessConflictException("A speaker with email '" + email + "' already exists.");
        }
        Speaker speaker = new Speaker();
        applyFields(speaker, dto, email);
        return toDto(speakerRepository.save(speaker));
    }

    public SpeakerDto update(Long id, SpeakerDto dto) {
        Speaker speaker = getEntity(id);
        String email = dto.getEmail().trim().toLowerCase(Locale.ROOT);
        if (speakerRepository.existsByEmailIgnoreCaseAndSpeakerIdNot(email, id)) {
            throw new BusinessConflictException("Email '" + email + "' is already assigned to another speaker.");
        }
        applyFields(speaker, dto, email);
        return toDto(speakerRepository.save(speaker));
    }

    public void delete(Long id) {
        Speaker speaker = getEntity(id);
        long sessionCount = sessionRepository.countBySpeaker_SpeakerId(id);
        if (sessionCount > 0) {
            throw new BusinessConflictException(
                    "Cannot delete speaker '" + speaker.getSpeakerName() + "' because they are assigned to "
                            + sessionCount + " session(s). Reassign those sessions first.");
        }
        speakerRepository.delete(speaker);
    }

    @Transactional(readOnly = true)
    public Speaker getEntity(Long id) {
        return speakerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Speaker not found with ID: " + id));
    }

    private void applyFields(Speaker speaker, SpeakerDto dto, String normalizedEmail) {
        speaker.setSpeakerName(dto.getSpeakerName().trim());
        speaker.setOrganisation(dto.getOrganisation().trim());
        speaker.setEmail(normalizedEmail);
        speaker.setPhone(dto.getPhone().trim());
        speaker.setExpertise(dto.getExpertise().trim());
    }

    public SpeakerDto toDto(Speaker speaker) {
        SpeakerDto dto = new SpeakerDto();
        dto.setSpeakerId(speaker.getSpeakerId());
        dto.setSpeakerName(speaker.getSpeakerName());
        dto.setOrganisation(speaker.getOrganisation());
        dto.setEmail(speaker.getEmail());
        dto.setPhone(speaker.getPhone());
        dto.setExpertise(speaker.getExpertise());
        dto.setSessionCount(sessionRepository.countBySpeaker_SpeakerId(speaker.getSpeakerId()));
        return dto;
    }
}
