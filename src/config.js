require('dotenv').config();

module.exports = {
  port: Number(process.env.MOVIE_SERVICE_PORT) || 3002,
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://cinema_admin:cinema_pass@localhost:5672',
  db: {
    host:     process.env.POSTGRES_MOVIE_HOST     || 'localhost',
    port:     Number(process.env.POSTGRES_MOVIE_PORT) || 5432,
    database: process.env.POSTGRES_MOVIE_DB       || 'movie_db',
    user:     process.env.POSTGRES_MOVIE_USER     || 'cinema_user',
    password: process.env.POSTGRES_MOVIE_PASSWORD || 'cinema_pass',
  }
};
