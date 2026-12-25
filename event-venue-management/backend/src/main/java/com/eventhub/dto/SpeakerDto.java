package com.eventhub.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class SpeakerDto {
    private Long speakerId;

    @NotBlank(message = "Speaker name is required")
    @Size(min = 2, max = 150, message = "Speaker name must be between 2 and 150 characters")
    private String speakerName;

    @NotBlank(message = "Organisation is required")
    @Size(min = 2, max = 150, message = "Organisation must be between 2 and 150 characters")
    private String organisation;

    @NotBlank(message = "Email is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 180, message = "Email must not exceed 180 characters")
    private String email;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[+0-9][0-9\\s\\-()]{6,22}$", message = "Phone number must contain valid digits and formatting")
    private String phone;

    @NotBlank(message = "Expertise is required")
    @Size(min = 2, max = 250, message = "Expertise must be between 2 and 250 characters")
    private String expertise;

    private long sessionCount;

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

    public long getSessionCount() { return sessionCount; }
    public void setSessionCount(long sessionCount) { this.sessionCount = sessionCount; }
}
