const amqp = require('amqplib');
const { rabbitmqUrl } = require('./config');
const pool = require('./db');

const QUEUE_NAME = 'booking_events';
const RETRY_DELAY_MS = 5000;

async function connectWithRetry(retries = 10) {
  for (let i = 0; i < retries; i++) {
    try {
      const connection = await amqp.connect(rabbitmqUrl);
      console.log('[MovieService] Connected to RabbitMQ');
      return connection;
    } catch (err) {
      console.warn(`[MovieService] RabbitMQ not ready, retrying in ${RETRY_DELAY_MS / 1000}s... (${i + 1}/${retries})`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
  throw new Error('[MovieService] Could not connect to RabbitMQ after maximum retries');
}

async function startConsumer() {
  try {
    const connection = await connectWithRetry();
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME, { durable: true });
    channel.prefetch(1);

    console.log(`[MovieService] Waiting for messages on queue: ${QUEUE_NAME}`);

    channel.consume(QUEUE_NAME, async (msg) => {
      if (!msg) return;

      try {
        const event = JSON.parse(msg.content.toString());
        console.log('[MovieService] Received event:', event);

        if (event.status === 'BOOKED' && event.scheduleId && event.seat) {
          await pool.query(
            `INSERT INTO booked_seats (schedule_id, seat_number, booking_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (schedule_id, seat_number) DO NOTHING`,
            [event.scheduleId, event.seat, event.bookingId]
          );
          console.log(
            `[MovieService] Seat ${event.seat} marked as BOOKED for schedule ${event.scheduleId}`
          );
        }

        channel.ack(msg);
      } catch (err) {
        console.error('[MovieService] Failed to process message:', err.message);
        channel.nack(msg, false, false);
      }
    });

    connection.on('close', () => {
      console.warn('[MovieService] RabbitMQ connection closed, reconnecting...');
      setTimeout(startConsumer, RETRY_DELAY_MS);
    });

    connection.on('error', (err) => {
      console.error('[MovieService] RabbitMQ connection error:', err.message);
    });

  } catch (err) {
    console.error('[MovieService] Consumer failed:', err.message);
    setTimeout(startConsumer, RETRY_DELAY_MS);
  }
}

module.exports = { startConsumer };
