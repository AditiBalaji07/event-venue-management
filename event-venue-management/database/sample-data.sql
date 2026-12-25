-- =============================================================================
-- Event Venue and Registration Management System
-- Sample Seed Data
-- =============================================================================

USE event_venue_db;

-- Venues
INSERT INTO venues (venue_code, venue_name, address, city, capacity, facilities) VALUES
('VEN-MUM-01', 'Grand Meridian Auditorium', '14 Bandra Kurla Complex, G Block', 'Mumbai', 280, '4K LED Wall, Line-Array Audio, Stage Lighting, Hybrid Streaming, Green Room'),
('VEN-MUM-02', 'Harbourfront Seminar Hall', '88 Worli Sea Face Road', 'Mumbai', 80, 'Dual Projectors, Wireless Mics, Acoustic Panels, High-Speed Wi-Fi'),
('VEN-BLR-01', 'Indiranagar Innovation Studio', '42 100 Feet Road, Indiranagar', 'Bengaluru', 60, 'Interactive Smartboard, Modular Seating, Recording Rig, Espresso Bar'),
('VEN-DEL-01', 'Lutyens Convention Pavilion', '12 Prithviraj Road, Central Delhi', 'New Delhi', 180, 'Main Stage, Simultaneous Translation Booths, Press Gallery, Accessibility Ramps'),
('VEN-CHN-01', 'Marina Executive Forum', '5 Sardar Patel Road, Guindy', 'Chennai', 120, 'Laser Projection, Video Conferencing, Breakout Pods, Backup Generator'),
('VEN-HYD-01', 'Cyberabad Workshop Lab', '20 HITEC City Main Ave', 'Hyderabad', 45, 'Power Strips at Every Desk, Dual Monitors, Whiteboards, Dedicated Fiber');

-- Events
INSERT INTO events (event_code, event_name, event_type, start_date, end_date, description, event_status) VALUES
('EVT-2027-01', 'Cloud Infrastructure Summit 2027', 'CONFERENCE', '2027-01-14', '2027-01-15', 'Two-day architecture conference exploring distributed systems, Kubernetes reliability, and sustainable cloud engineering.', 'PUBLISHED'),
('EVT-2027-02', 'Applied AI Systems Workshop', 'WORKSHOP', '2027-01-22', '2027-01-22', 'Intensive hands-on workshop covering evaluation harnesses, retrieval pipelines, and production observability.', 'PUBLISHED'),
('EVT-2027-03', 'Urban Facilities Leadership Forum', 'SEMINAR', '2027-02-04', '2027-02-05', 'Executive forum bringing together campus planners, architects, and operations leads to benchmark smart facility ops.', 'PUBLISHED'),
('EVT-2026-12', 'Q4 Engineering Town Hall', 'INTERNAL', '2026-12-24', '2026-12-26', 'Year-end internal review of platform milestones, reliability metrics, and Q1 delivery roadmap.', 'ONGOING'),
('EVT-2026-11', 'Design Systems Day 2026', 'CONFERENCE', '2026-11-18', '2026-11-19', 'Cross-functional conference on accessible component libraries, typography tokens, and Figma-to-code handoffs.', 'COMPLETED'),
('EVT-2027-04', 'Spring Security & Resilience Clinic', 'WORKSHOP', '2027-02-18', '2027-02-19', 'Draft clinic focused on resilient API design, database tuning, and incident response drills.', 'DRAFT');

-- Speakers
INSERT INTO speakers (speaker_name, organisation, email, phone, expertise) VALUES
('Dr. Ananya Deshmukh', 'Meridian Cloud Labs', 'ananya.deshmukh@meridiancloud.in', '+91 98201 44102', 'Distributed Systems, Kubernetes, FinOps'),
('Rohan Kulkarni', 'Apex Infrastructure', 'rohan.kulkarni@apexinfra.in', '+91 98450 22319', 'Platform Engineering, SRE, Multi-Region Databases'),
('Meera Nair', 'VectorScale AI', 'meera.nair@vectorscale.ai', '+91 97401 88210', 'Applied ML, LLM Evaluation, Retrieval Systems'),
('Vikramaditya Rao', 'CivicBuild Architecture', 'vikram.rao@civicbuild.in', '+91 98110 73940', 'Sustainable Venues, Smart Facilities, Spatial Ops'),
('Priya Subramanian', 'SouthBay Software', 'priya.s@southbaysoft.com', '+91 94440 11285', 'Java, Spring Boot, API Architecture'),
('Kabir Malhotra', 'NorthStar Design Co.', 'kabir@northstardesign.co', '+91 98180 55472', 'Design Systems, Accessibility, Interaction Design'),
('Siddharth Verma', 'Deccan Data Systems', 'siddharth.v@deccandata.in', '+91 90001 66734', 'MySQL Performance, Data Modeling, Observability');

-- Sessions
INSERT INTO sessions (event_id, venue_id, speaker_id, session_title, start_date_time, end_date_time, session_capacity) VALUES
-- Cloud Infrastructure Summit 2027 (2027-01-14 to 2027-01-15)
(1, 1, 1, 'Keynote: Designing Resilient Cloud Footprints', '2027-01-14 09:30:00', '2027-01-14 11:00:00', 220),
(1, 2, 2, 'Zero-Downtime Database Migrations at Scale', '2027-01-14 11:30:00', '2027-01-14 13:00:00', 70),
(1, 1, 5, 'Clean REST Contracts with Spring Boot', '2027-01-14 14:30:00', '2027-01-14 16:00:00', 160),
(1, 2, 7, 'MySQL InnoDB Indexing Deep Dive', '2027-01-15 10:00:00', '2027-01-15 11:30:00', 65),
(1, 1, 1, 'Closing Panel: Cloud Economics in 2027', '2027-01-15 14:00:00', '2027-01-15 15:30:00', 180),
-- Applied AI Systems Workshop (2027-01-22)
(2, 3, 3, 'Building Reliable Evaluation Pipelines', '2027-01-22 09:30:00', '2027-01-22 12:30:00', 45),
(2, 3, 7, 'Telemetry & Trace Storage Patterns', '2027-01-22 14:00:00', '2027-01-22 16:30:00', 40),
-- Urban Facilities Leadership Forum (2027-02-04 to 2027-02-05)
(3, 4, 4, 'Adaptive Venue Scheduling for Multi-Track Campuses', '2027-02-04 10:00:00', '2027-02-04 12:00:00', 140),
(3, 5, 4, 'Energy-Aware Auditorium Operations', '2027-02-05 11:00:00', '2027-02-05 12:30:00', 95),
-- Q4 Engineering Town Hall (2026-12-24 to 2026-12-26)
(4, 1, 2, '2026 Reliability Scorecard & Incident Review', '2026-12-25 10:00:00', '2026-12-25 11:30:00', 180),
(4, 2, 5, 'Q1 Platform Engineering Kickoff', '2026-12-26 14:00:00', '2026-12-26 15:30:00', 75),
-- Design Systems Day 2026 (Completed)
(5, 3, 6, 'Accessible Tokens and Component Governance', '2026-11-18 10:00:00', '2026-11-18 12:00:00', 55),
(5, 6, 6, 'Hands-On Responsive Layout Clinic', '2026-11-19 14:00:00', '2026-11-19 16:00:00', 40);

-- Registrations
INSERT INTO registrations (event_id, attendee_name, attendee_email, phone, registration_date, registration_status, session_selection) VALUES
(1, 'Aarav Mehta', 'aarav.mehta@fincore.in', '+91 98200 10201', '2026-12-10', 'CONFIRMED', 'Keynote, Clean REST Contracts'),
(1, 'Sneha Patel', 'sneha.patel@brightworks.in', '+91 98200 10202', '2026-12-12', 'CONFIRMED', 'Keynote, Zero-Downtime DB Migrations'),
(1, 'Devansh Sharma', 'devansh.s@cloudgrid.io', '+91 98200 10203', '2026-12-14', 'CONFIRMED', 'MySQL InnoDB Indexing Deep Dive'),
(1, 'Neha Iyer', 'neha.iyer@axisdigital.in', '+91 98200 10204', '2026-12-15', 'CONFIRMED', 'Keynote, Closing Panel'),
(1, 'Karthik Reddy', 'karthik.r@orbitlabs.in', '+91 98200 10205', '2026-12-16', 'WAITLISTED', 'Clean REST Contracts'),
(1, 'Ishita Joshi', 'ishita.joshi@verve.tech', '+91 98200 10206', '2026-12-17', 'CANCELLED', 'Keynote'),
(2, 'Rahul Menon', 'rahul.menon@datasense.in', '+91 98451 20301', '2026-12-18', 'CONFIRMED', 'Building Reliable Evaluation Pipelines'),
(2, 'Tanvi Deshpande', 'tanvi.d@synthai.in', '+91 98451 20302', '2026-12-19', 'CONFIRMED', 'Full Workshop Track'),
(2, 'Arjun Kapoor', 'arjun.kapoor@neoworks.in', '+91 98451 20303', '2026-12-20', 'CONFIRMED', 'Telemetry & Trace Storage Patterns'),
(2, 'Divya Krishnan', 'divya.k@mlfoundry.in', '+91 98451 20304', '2026-12-21', 'CONFIRMED', 'Full Workshop Track'),
(3, 'Harshvardhan Singh', 'harsh.s@metrofacilities.in', '+91 98111 30401', '2026-12-19', 'CONFIRMED', 'Adaptive Venue Scheduling'),
(3, 'Pooja Bhatia', 'pooja.bhatia@urbanplan.in', '+91 98111 30402', '2026-12-22', 'CONFIRMED', 'Energy-Aware Auditorium Operations'),
(3, 'Manish Gupta', 'manish.g@infraops.in', '+91 98111 30403', '2026-12-23', 'CANCELLED', 'Adaptive Venue Scheduling'),
(4, 'Riya Chatterjee', 'riya.c@eventhub.internal', '+91 98300 40501', '2026-12-20', 'CONFIRMED', '2026 Reliability Scorecard'),
(4, 'Nikhil Bansal', 'nikhil.b@eventhub.internal', '+91 98300 40502', '2026-12-21', 'CONFIRMED', 'Q1 Platform Engineering Kickoff'),
(4, 'Sanya Malhotra', 'sanya.m@eventhub.internal', '+91 98300 40503', '2026-12-22', 'CONFIRMED', 'Both Town Hall Sessions'),
(5, 'Aditi Rao', 'aditi.rao@pixelcraft.in', '+91 97400 50601', '2026-11-05', 'CONFIRMED', 'Accessible Tokens'),
(5, 'Varun Krishnan', 'varun.k@studio9.in', '+91 97400 50602', '2026-11-08', 'CONFIRMED', 'Hands-On Responsive Layout Clinic');
