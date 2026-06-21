CREATE TABLE IF NOT EXISTS movies (
  id        SERIAL PRIMARY KEY,
  title     VARCHAR(200) NOT NULL,
  genre     VARCHAR(100) NOT NULL,
  duration  INT NOT NULL
);

CREATE TABLE IF NOT EXISTS schedules (
  id         SERIAL PRIMARY KEY,
  movie_id   INT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  studio     VARCHAR(50) NOT NULL,
  show_time  TIMESTAMP NOT NULL,
  price      NUMERIC(12, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS booked_seats (
  id          SERIAL PRIMARY KEY,
  schedule_id INT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  seat_number VARCHAR(10) NOT NULL,
  booking_id  INT,
  UNIQUE(schedule_id, seat_number)
);

INSERT INTO movies (title, genre, duration) VALUES
  ('Avengers: Endgame',     'Action',  181),
  ('Interstellar',          'Sci-Fi',  169),
  ('The Dark Knight',       'Action',  152),
  ('Inception',             'Sci-Fi',  148),
  ('Spider-Man: No Way Home','Action', 148)
ON CONFLICT DO NOTHING;

INSERT INTO schedules (movie_id, studio, show_time, price) VALUES
  (1, 'Studio 1', NOW() + INTERVAL '1 day 10:00:00', 45000),
  (1, 'Studio 2', NOW() + INTERVAL '1 day 13:00:00', 45000),
  (2, 'Studio 1', NOW() + INTERVAL '1 day 16:00:00', 50000),
  (3, 'Studio 3', NOW() + INTERVAL '2 days 11:00:00', 45000),
  (4, 'Studio 2', NOW() + INTERVAL '2 days 14:00:00', 55000)
ON CONFLICT DO NOTHING;
