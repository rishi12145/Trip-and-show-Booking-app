// controllers/concertController.js
import Concert from '../models/Concert.js';
import sequelize from '../config/db.js';
import { Op } from 'sequelize';

export const getConcerts = async (req, res) => {
  try {
    const concerts = await Concert.findAll();
    console.log('Fetched concerts:', concerts);
    res.json(concerts);
  } catch (error) {
    console.error('Error fetching concerts:', error);
    res.status(500).json({ message: 'Error fetching concerts', error: error.message });
  }
};

export const searchConcerts = async (req, res) => {
  const { location } = req.query;
  let queryOptions = { where: {} };

  if (location) {
    queryOptions.where.location = { [Op.like]: `%${location}%` };
  }

  try {
    const concerts = await Concert.findAll(queryOptions);
    console.log('Search results:', concerts);
    res.json(concerts);
  } catch (error) {
    console.error('Error searching concerts:', error);
    res.status(500).json({ message: 'Error searching concerts', error: error.message });
  }
};

export const bookConcert = async (req, res) => {
  const { concertId, noTickets } = req.body;
  const userId = req.user.userId;
  if (!concertId || !noTickets) {
    return res.status(400).json({ message: 'concertId and noTickets are required' });
  }
  try {
    // Fetch price from the concerts table
    const [concert] = await sequelize.query('SELECT price FROM concerts WHERE id = ?', {
      replacements: [concertId],
      type: sequelize.QueryTypes.SELECT,
    });
    if (!concert) {
      return res.status(404).json({ message: 'Concert not found' });
    }
    const price = concert.price;

    // Insert booking after payment
    await sequelize.query(
      'INSERT INTO bookings (userId, type, itemId, booking_date, no_tickets, price) VALUES (?, ?, ?, NOW(), ?, ?)',
      {
        replacements: [userId, 'concert', concertId, noTickets, price],
      }
    );
    res.json({ message: 'Concert booked successfully' });
  } catch (error) {
    console.error('Error booking concert:', error);
    res.status(500).json({ message: 'Error booking concert', error: error.message });
  }
};

export const createConcert = async (req, res) => {
  const { name, artist, location, date, time, price, seats_available } = req.body;
  const imagePath = req.file ? req.file.path : null;

  if (!name || !artist || !location || !date || !time || !price || !seats_available) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    await Concert.create({
      name,
      artist,
      location,
      date,
      time,
      price,
      seats_available,
      image_path: imagePath,
    });
    res.json({ message: 'Concert created successfully' });
  } catch (error) {
    console.error('Error creating concert:', error);
    res.status(500).json({ message: 'Error creating concert', error: error.message });
  }
};