const express = require('express');
const { port } = require('./config');
const pool = require('./db');
const { startConsumer } = require('./consumer');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'MovieService',
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

app.get('/movies', async (_req, res) => {
  const result = await pool.query('SELECT * FROM movies ORDER BY id');
  return res.json({
    success: true,
    message: 'Movies fetched successfully',
    data: result.rows
  });
});

app.get('/movies/:id', async (req, res) => {
  const movieId = Number(req.params.id);

  if (!Number.isInteger(movieId) || movieId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid movie ID' });
  }

  const result = await pool.query('SELECT * FROM movies WHERE id = $1', [movieId]);

  if (result.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Movie not found' });
  }

  return res.json({
    success: true,
    message: 'Movie fetched successfully',
    data: result.rows[0]
  });
});

app.post('/movies', async (req, res) => {
  const { title, genre, duration } = req.body;

  if (!title || !genre || !duration) {
    return res.status(400).json({
      success: false,
      message: 'title, genre, and duration are required'
    });
  }

  const result = await pool.query(
    'INSERT INTO movies (title, genre, duration) VALUES ($1, $2, $3) RETURNING *',
    [title, genre, Number(duration)]
  );

  return res.status(201).json({
    success: true,
    message: 'Movie created successfully',
    data: result.rows[0]
  });
});

app.get('/schedules', async (_req, res) => {
  const result = await pool.query(`
    SELECT
      s.id,
      s.studio,
      s.show_time,
      s.price,
      m.id   AS movie_id,
      m.title,
      m.genre,
      m.duration
    FROM schedules s
    JOIN movies m ON m.id = s.movie_id
    ORDER BY s.show_time
  `);

  return res.json({
    success: true,
    message: 'Schedules fetched successfully',
    data: result.rows
  });
});

app.get('/schedules/:id', async (req, res) => {
  const scheduleId = Number(req.params.id);

  if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid schedule ID' });
  }

  const result = await pool.query(`
    SELECT
      s.id,
      s.studio,
      s.show_time,
      s.price,
      m.id   AS movie_id,
      m.title,
      m.genre,
      m.duration
    FROM schedules s
    JOIN movies m ON m.id = s.movie_id
    WHERE s.id = $1
  `, [scheduleId]);

  if (result.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Schedule not found' });
  }

  const seatsResult = await pool.query(
    'SELECT seat_number FROM booked_seats WHERE schedule_id = $1',
    [scheduleId]
  );

  const schedule = result.rows[0];
  schedule.booked_seats = seatsResult.rows.map((r) => r.seat_number);

  return res.json({
    success: true,
    message: 'Schedule fetched successfully',
    data: schedule
  });
});

app.post('/schedules', async (req, res) => {
  const { movie_id, studio, show_time, price } = req.body;

  if (!movie_id || !studio || !show_time || !price) {
    return res.status(400).json({
      success: false,
      message: 'movie_id, studio, show_time, and price are required'
    });
  }

  const movieCheck = await pool.query('SELECT id FROM movies WHERE id = $1', [movie_id]);
  if (movieCheck.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Movie not found' });
  }

  const result = await pool.query(
    'INSERT INTO schedules (movie_id, studio, show_time, price) VALUES ($1, $2, $3, $4) RETURNING *',
    [movie_id, studio, show_time, price]
  );

  return res.status(201).json({
    success: true,
    message: 'Schedule created successfully',
    data: result.rows[0]
  });
});

app.get('/schedules/:id/seats', async (req, res) => {
  const scheduleId = Number(req.params.id);

  const result = await pool.query(
    'SELECT seat_number, booking_id FROM booked_seats WHERE schedule_id = $1',
    [scheduleId]
  );

  return res.json({
    success: true,
    message: 'Booked seats fetched successfully',
    data: {
      schedule_id: scheduleId,
      booked_seats: result.rows
    }
  });
});

app.use((error, _req, res, _next) => {
  console.error('[MovieService] Error:', error.message);
  res.status(500).json({ success: false, message: error.message || 'Internal server error' });
});

if (require.main === module) {
  startConsumer().catch((err) => {
    console.error('[MovieService] Consumer startup error:', err.message);
  });

  app.listen(port, () => {
    console.log(`[MovieService] running on http://localhost:${port}`);
  });
}

module.exports = app;
