// controllers/movieController.js
import Movie from '../models/Movie.js';
import sequelize from '../config/db.js';
import { Op } from 'sequelize';

export const getMovies = async (req, res) => {
  try {
    const movies = await Movie.findAll();
    console.log('Fetched movies:', movies);
    res.json(movies);
  } catch (error) {
    console.error('Error fetching movies:', error);
    res.status(500).json({ message: 'Error fetching movies', error: error.message });
  }
};

export const searchMovies = async (req, res) => {
  const { cinema_hall } = req.query;
  let queryOptions = { where: {} };

  if (cinema_hall) {
    queryOptions.where.cinema_hall = { [Op.like]: `%${cinema_hall}%` };
  }

  try {
    const movies = await Movie.findAll(queryOptions);
    console.log('Search results:', movies);
    res.json(movies);
  } catch (error) {
    console.error('Error searching movies:', error);
    res.status(500).json({ message: 'Error searching movies', error: error.message });
  }
};

export const bookMovie = async (req, res) => {
  const { movieId, noTickets } = req.body;
  const userId = req.user.userId;
  if (!movieId || !noTickets) {
    return res.status(400).json({ message: 'movieId and noTickets are required' });
  }
  try {
    // Fetch price from the movies table
    const [movie] = await sequelize.query('SELECT price FROM movies WHERE id = ?', {
      replacements: [movieId],
      type: sequelize.QueryTypes.SELECT,
    });
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    const price = movie.price;

    // Insert booking after payment
    await sequelize.query(
      'INSERT INTO bookings (userId, type, itemId, booking_date, no_tickets, price) VALUES (?, ?, ?, NOW(), ?, ?)',
      {
        replacements: [userId, 'movie', movieId, noTickets, price],
      }
    );
    res.json({ message: 'Movie booked successfully' });
  } catch (error) {
    console.error('Error booking movie:', error);
    res.status(500).json({ message: 'Error booking movie', error: error.message });
  }
};

export const createMovie = async (req, res) => {
  const { title, language, genre, cinema_hall, show_date, show_time, price, seats_available } = req.body;
  const imagePath = req.file ? req.file.path : null;

  if (!title || !language || !genre || !cinema_hall || !show_date || !show_time || !price || !seats_available) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    await Movie.create({
      title,
      language,
      genre,
      cinema_hall,
      show_date,
      show_time,
      price,
      seats_available,
      image_path: imagePath,
    });
    res.json({ message: 'Movie created successfully' });
  } catch (error) {
    console.error('Error creating movie:', error);
    res.status(500).json({ message: 'Error creating movie', error: error.message });
  }
};