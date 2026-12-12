// controllers/flightController.js
import Flight from '../models/Flight.js';
import sequelize from '../config/db.js';
import { Op } from 'sequelize';

export const getFlights = async (req, res) => {
  try {
    const flights = await Flight.findAll();
    console.log('Fetched flights:', flights);
    res.json(flights);
  } catch (error) {
    console.error('Error fetching flights:', error);
    res.status(500).json({ message: 'Error fetching flights', error: error.message });
  }
};

export const searchFlights = async (req, res) => {
  const { source } = req.query;
  let queryOptions = { where: {} };

  if (source) {
    queryOptions.where.source = { [Op.like]: `%${source}%` };
  }

  try {
    const flights = await Flight.findAll(queryOptions);
    console.log('Search results:', flights);
    res.json(flights);
  } catch (error) {
    console.error('Error searching flights:', error);
    res.status(500).json({ message: 'Error searching flights', error: error.message });
  }
};

export const bookFlight = async (req, res) => {
  const { flightId, noTickets } = req.body;
  const userId = req.user.userId;
  if (!flightId || !noTickets) {
    return res.status(400).json({ message: 'flightId and noTickets are required' });
  }
  try {
    // Fetch price from the flights table
    const [flight] = await sequelize.query('SELECT price FROM flights WHERE id = ?', {
      replacements: [flightId],
      type: sequelize.QueryTypes.SELECT,
    });
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    const price = flight.price;

    // Insert booking after payment
    await sequelize.query(
      'INSERT INTO bookings (userId, type, itemId, booking_date, no_tickets, price) VALUES (?, ?, ?, NOW(), ?, ?)',
      {
        replacements: [userId, 'flight', flightId, noTickets, price],
      }
    );
    res.json({ message: 'Flight booked successfully' });
  } catch (error) {
    console.error('Error booking flight:', error);
    res.status(500).json({ message: 'Error booking flight', error: error.message });
  }
};

export const createFlight = async (req, res) => {
  const { airline_name, source, destination, departure_time, arrival_time, price, seats_available } = req.body;
  const imagePath = req.file ? req.file.path : null;

  if (!airline_name || !source || !destination || !departure_time || !arrival_time || !price || !seats_available) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    await Flight.create({
      airline_name,
      source,
      destination,
      departure_time,
      arrival_time,
      price,
      seats_available,
      image_path: imagePath,
    });
    res.json({ message: 'Flight created successfully' });
  } catch (error) {
    console.error('Error creating flight:', error);
    res.status(500).json({ message: 'Error creating flight', error: error.message });
  }
};