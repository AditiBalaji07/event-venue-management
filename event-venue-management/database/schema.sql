-- =============================================================================
-- Event Venue and Registration Management System
-- MySQL 8.0+ Schema (InnoDB)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS event_venue_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE event_venue_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS registrations;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS speakers;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS venues;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Venue Master
CREATE TABLE venues (
    venue_id    BIGINT       NOT NULL AUTO_INCREMENT,
    venue_code  VARCHAR(30)  NOT NULL,
    venue_name  VARCHAR(150) NOT NULL,
    address     VARCHAR(255) NOT NULL,
    city        VARCHAR(100) NOT NULL,
    capacity    INT          NOT NULL,
    facilities  VARCHAR(500) NULL,
    CONSTRAINT pk_venues PRIMARY KEY (venue_id),
    CONSTRAINT uq_venues_code UNIQUE (venue_code),
    CONSTRAINT chk_venues_capacity CHECK (capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Event Master & Lifecycle
CREATE TABLE events (
    event_id     BIGINT       NOT NULL AUTO_INCREMENT,
    event_code   VARCHAR(30)  NOT NULL,
    event_name   VARCHAR(180) NOT NULL,
    event_type   VARCHAR(40)  NOT NULL,
    start_date   DATE         NOT NULL,
    end_date     DATE         NOT NULL,
    description  TEXT         NULL,
    event_status VARCHAR(30)  NOT NULL DEFAULT 'DRAFT',
    CONSTRAINT pk_events PRIMARY KEY (event_id),
    CONSTRAINT uq_events_code UNIQUE (event_code),
    CONSTRAINT chk_events_dates CHECK (end_date >= start_date),
    CONSTRAINT chk_events_status CHECK (event_status IN ('DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Speaker Directory
CREATE TABLE speakers (
    speaker_id   BIGINT       NOT NULL AUTO_INCREMENT,
    speaker_name VARCHAR(150) NOT NULL,
    organisation VARCHAR(150) NOT NULL,
    email        VARCHAR(180) NOT NULL,
    phone        VARCHAR(25)  NOT NULL,
    expertise    VARCHAR(250) NOT NULL,
    CONSTRAINT pk_speakers PRIMARY KEY (speaker_id),
    CONSTRAINT uq_speakers_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Session Scheduling (Links Event, Venue, Speaker)
CREATE TABLE sessions (
    session_id       BIGINT       NOT NULL AUTO_INCREMENT,
    event_id         BIGINT       NOT NULL,
    venue_id         BIGINT       NOT NULL,
    speaker_id       BIGINT       NOT NULL,
    session_title    VARCHAR(200) NOT NULL,
    start_date_time  DATETIME     NOT NULL,
    end_date_time    DATETIME     NOT NULL,
    session_capacity INT          NOT NULL,
    CONSTRAINT pk_sessions PRIMARY KEY (session_id),
    CONSTRAINT fk_sessions_event FOREIGN KEY (event_id)
        REFERENCES events (event_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_sessions_venue FOREIGN KEY (venue_id)
        REFERENCES venues (venue_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_sessions_speaker FOREIGN KEY (speaker_id)
        REFERENCES speakers (speaker_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT chk_sessions_times CHECK (end_date_time > start_date_time),
    CONSTRAINT chk_sessions_capacity CHECK (session_capacity > 0),
    INDEX idx_sessions_event (event_id),
    INDEX idx_sessions_venue_time (venue_id, start_date_time, end_date_time),
    INDEX idx_sessions_speaker_time (speaker_id, start_date_time, end_date_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Attendee Registrations
CREATE TABLE registrations (
    registration_id     BIGINT       NOT NULL AUTO_INCREMENT,
    event_id            BIGINT       NOT NULL,
    attendee_name       VARCHAR(150) NOT NULL,
    attendee_email      VARCHAR(180) NOT NULL,
    phone               VARCHAR(25)  NOT NULL,
    registration_date   DATE         NOT NULL,
    registration_status VARCHAR(30)  NOT NULL DEFAULT 'CONFIRMED',
    session_selection   VARCHAR(300) NULL,
    CONSTRAINT pk_registrations PRIMARY KEY (registration_id),
    CONSTRAINT fk_registrations_event FOREIGN KEY (event_id)
        REFERENCES events (event_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT chk_registrations_status CHECK (registration_status IN ('CONFIRMED', 'WAITLISTED', 'CANCELLED')),
    INDEX idx_registrations_event_status (event_id, registration_status),
    INDEX idx_registrations_email (attendee_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
