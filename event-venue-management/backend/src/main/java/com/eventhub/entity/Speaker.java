package com.eventhub.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "speakers", uniqueConstraints = {
        @UniqueConstraint(name = "uq_speakers_email", columnNames = "email")
})
public class Speaker {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "speaker_id")
    private Long speakerId;

    @NotBlank(message = "Speaker name is required")
    @Size(max = 150, message = "Speaker name must not exceed 150 characters")
    @Column(name = "speaker_name", nullable = false, length = 150)
    private String speakerName;

    @NotBlank(message = "Organisation is required")
    @Size(max = 150, message = "Organisation must not exceed 150 characters")
    @Column(name = "organisation", nullable = false, length = 150)
    private String organisation;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 180, message = "Email must not exceed 180 characters")
    @Column(name = "email", nullable = false, length = 180, unique = true)
    private String email;

    @NotBlank(message = "Phone number is required")
    @Size(max = 25, message = "Phone number must not exceed 25 characters")
    @Column(name = "phone", nullable = false, length = 25)
    private String phone;

    @NotBlank(message = "Expertise is required")
    @Size(max = 250, message = "Expertise must not exceed 250 characters")
    @Column(name = "expertise", nullable = false, length = 250)
    private String expertise;

    public Speaker() {}

    public Long getSpeakerId() { return speakerId; }
    public void setSpeakerId(Long speakerId) { this.speakerId = speakerId; }

    public String getSpeakerName() { return speakerName; }
    public void setSpeakerName(String speakerName) { this.speakerName = speakerName; }

    public String getOrganisation() { return organisation; }
    public void setOrganisation(String organisation) { this.organisation = organisation; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getExpertise() { return expertise; }
    public void setExpertise(String expertise) { this.expertise = expertise; }
}
