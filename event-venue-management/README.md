# Event Venue and Registration Management System

An end-to-end **Event Operations Portal** built with **Angular 19**, **Spring Boot 3.4 (Java 21)**, and **MySQL 8 (InnoDB)**. Coordinators can manage venues, events, speakers, conflict-checked session schedules, and attendee registrations with real-time capacity enforcement.

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Angular 19 (standalone components, Router, Reactive Forms, HttpClient, CSS design system) |
| Backend | Spring Boot 3.4.3, Java 21, Spring Web, Spring Data JPA, Jakarta Bean Validation |
| Database | MySQL 8.0+ (`InnoDB`, `utf8mb4`, PK/FK/UNIQUE/CHECK constraints) |
| Testing | Postman collection (`postman/Event_Venue_Management.postman_collection.json`), curl, Angular UI |

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    VENUES ||--o{ SESSIONS : "hosts"
    EVENTS ||--o{ SESSIONS : "contains"
    SPEAKERS ||--o{ SESSIONS : "presents"
    EVENTS ||--o{ REGISTRATIONS : "receives"

    VENUES {
        BIGINT venue_id PK
        VARCHAR venue_code UK "NOT NULL"
        VARCHAR venue_name "NOT NULL"
        VARCHAR address "NOT NULL"
        VARCHAR city "NOT NULL"
        INT capacity "NOT NULL, > 0"
        VARCHAR facilities "NULL (optional)"
    }

    EVENTS {
        BIGINT event_id PK
        VARCHAR event_code UK "NOT NULL"
        VARCHAR event_name "NOT NULL"
        VARCHAR event_type "NOT NULL"
        DATE start_date "NOT NULL"
        DATE end_date "NOT NULL, >= start_date"
        TEXT description "NULL (optional)"
        VARCHAR event_status "NOT NULL"
    }

    SPEAKERS {
        BIGINT speaker_id PK
        VARCHAR speaker_name "NOT NULL"
        VARCHAR organisation "NOT NULL"
        VARCHAR email UK "NOT NULL"
        VARCHAR phone "NOT NULL"
        VARCHAR expertise "NOT NULL"
    }

    SESSIONS {
        BIGINT session_id PK
        BIGINT event_id FK "NOT NULL"
        BIGINT venue_id FK "NOT NULL"
        BIGINT speaker_id FK "NOT NULL"
        VARCHAR session_title "NOT NULL"
        DATETIME start_date_time "NOT NULL"
        DATETIME end_date_time "NOT NULL, > start_date_time"
        INT session_capacity "NOT NULL, > 0"
    }

    REGISTRATIONS {
        BIGINT registration_id PK
        BIGINT event_id FK "NOT NULL"
        VARCHAR attendee_name "NOT NULL"
        VARCHAR attendee_email "NOT NULL"
        VARCHAR phone "NOT NULL"
        DATE registration_date "NOT NULL"
        VARCHAR registration_status "NOT NULL"
        VARCHAR session_selection "NULL (optional)"
    }
```

---

## REST API Summary

| Resource | Endpoints | Notes |
| --- | --- | --- |
| Dashboard | `GET /api/dashboard` | Live totals, event statuses, upcoming events/sessions, recent registrations |
| Venues | `GET /api/venues?search=`, `GET /api/venues/{id}`, `POST /api/venues`, `PUT /api/venues/{id}`, `DELETE /api/venues/{id}` | Unique `venueCode`; rejects delete if referenced by sessions |
| Events | `GET /api/events?search=&status=`, `GET /api/events/{id}`, `POST /api/events`, `PUT /api/events/{id}`, `PATCH /api/events/{id}/status`, `DELETE /api/events/{id}` | Unique `eventCode`; guards date edits against existing sessions |
| Speakers | `GET /api/speakers?search=`, `GET /api/speakers/{id}`, `POST /api/speakers`, `PUT /api/speakers/{id}`, `DELETE /api/speakers/{id}` | Unique `email`; rejects delete if assigned to sessions |
| Sessions | `GET /api/sessions?eventId=&venueId=&speakerId=&search=`, `GET /api/sessions/{id}`, `POST /api/sessions`, `PUT /api/sessions/{id}`, `DELETE /api/sessions/{id}` | Prevents venue/speaker overlaps, validates event dates & venue capacity |
| Registrations | `GET /api/registrations?eventId=&status=&search=`, `GET /api/registrations/{id}`, `POST /api/registrations`, `PUT /api/registrations/{id}`, `PATCH /api/registrations/{id}/status`, `DELETE /api/registrations/{id}` | Enforces active capacity limit & duplicate email prevention |

---

## Business Rules & Status/Deletion Policies

1. **Venue Schedule Overlap (`409 Conflict`)**: Two sessions at the same venue cannot overlap (`existing.start < new.end && existing.end > new.start`). Back-to-back sessions (`11:00` end / `11:00` start) are permitted.
2. **Speaker Schedule Overlap (`409 Conflict`)**: A speaker cannot be booked into two overlapping sessions, even at different venues.
3. **Event Date Bounds (`400 Bad Request` / `409 Conflict`)**: Sessions must start and end within their parent event's `startDate..endDate`. Updating event dates so an existing session falls outside is rejected.
4. **Venue Capacity Guard (`400 Bad Request` / `409 Conflict`)**: `sessionCapacity` cannot exceed the venue's `capacity`. Reducing a venue's capacity below any scheduled session's capacity is rejected.
5. **Active Registration Capacity (`409 Conflict`)**: Active registrations (`CONFIRMED` + `WAITLISTED`) cannot exceed the event's aggregate session capacity. `CANCELLED` registrations do **not** count toward active capacity.
6. **Duplicate Active Registration (`409 Conflict`)**: The same `attendeeEmail` cannot hold multiple active registrations for the same event.
7. **Referential Delete Guards (`409 Conflict`)**: Venues, speakers, and events with dependent sessions or registrations cannot be hard-deleted. Use status transitions (`CANCELLED` on events/registrations) instead.

---

## Local Setup Instructions

### 1. Database (MySQL 8)
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample-data.sql
```
Create a dedicated database user (avoid committing real passwords):
```sql
CREATE USER 'eventhub'@'localhost' IDENTIFIED BY '<your-password>';
GRANT ALL PRIVILEGES ON event_venue_db.* TO 'eventhub'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Backend (Spring Boot)
```bash
cd backend
export DB_URL="jdbc:mysql://localhost:3306/event_venue_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME="eventhub"
export DB_PASSWORD="<your-password>"
mvn spring-boot:run
```
API runs at `http://localhost:8080/api`.

### 3. Frontend (Angular)
```bash
cd frontend
npm install
npm start
```
UI runs at `http://localhost:4200` and connects directly to `http://localhost:8080/api`.

---

## Project-Specific Test Scenarios (Section 9)

- Create an event, venue, and speaker; schedule a valid session.
- Attempt a **venue overlap** and verify HTTP `409` rejection with conflict message.
- Attempt a **speaker overlap** and verify HTTP `409` rejection with conflict message.
- Register attendees and verify active count & remaining capacity update dynamically.
- Cancel a registration (`PATCH /api/registrations/{id}/status`) and verify active count decreases immediately.
- Shrink an event's date range so an existing session falls outside and verify HTTP `409` rejection.
