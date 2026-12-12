// controllers/cabController.js
import Cab from '../models/Cab.js';
import sequelize from '../config/db.js';
import { Op } from 'sequelize';

export const getCabs = async (req, res) => {
  try {
    const cabs = await Cab.findAll({
      raw: true, // This will return plain objects instead of Sequelize instances
      attributes: {
        include: [
          [sequelize.cast(sequelize.col('price'), 'DECIMAL(10,2)'), 'price']
        ]
      }
    });
    console.log('Fetched cabs:', cabs);
    res.json(cabs);
  } catch (error) {
    console.error('Error fetching cabs:', error);
    res.status(500).json({ message: 'Error fetching cabs', error: error.message });
  }
};

export const searchCabs = async (req, res) => {
  const { pickup_location } = req.query;
  let queryOptions = { where: {} };

  if (pickup_location) {
    queryOptions.where.pickup_location = { [Op.like]: `%${pickup_location}%` };
  }

  try {
    const cabs = await Cab.findAll(queryOptions);
    console.log('Search results:', cabs);
    res.json(cabs);
  } catch (error) {
    console.error('Error searching cabs:', error);
    res.status(500).json({ message: 'Error searching cabs', error: error.message });
  }
};

export const bookCab = async (req, res) => {
  const { cabId, noSeats } = req.body;
  const userId = req.user.userId;
  if (!cabId || !noSeats) {
    return res.status(400).json({ message: 'cabId and noSeats are required' });
  }
  try {
    // Fetch price from the cabs table
    const [cab] = await sequelize.query('SELECT price FROM cabs WHERE id = ?', {
      replacements: [cabId],
      type: sequelize.QueryTypes.SELECT,
    });
    if (!cab) {
      return res.status(404).json({ message: 'Cab not found' });
    }
    const price = cab.price;

    // Insert booking after payment
    await sequelize.query(
      'INSERT INTO bookings (userId, type, itemId, booking_date, no_tickets, price) VALUES (?, ?, ?, NOW(), ?, ?)',
      {
        replacements: [userId, 'cab', cabId, noSeats, price],
      }
    );
    res.json({ message: 'Cab booked successfully' });
  } catch (error) {
    console.error('Error booking cab:', error);
    res.status(500).json({ message: 'Error booking cab', error: error.message });
  }
};

export const createCab = async (req, res) => {
  const { cab_type, driver_name, pickup_location, drop_location, price, seats } = req.body;
  const imagePath = req.file ? req.file.path : null;

  if (!cab_type || !driver_name || !pickup_location || !drop_location || !price || !seats) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    await Cab.create({
      cab_type,
      driver_name,
      pickup_location,
      drop_location,
      price,
      seats,
      image_path: imagePath,
    });
    res.json({ message: 'Cab created successfully' });
  } catch (error) {
    console.error('Error creating cab:', error);
    res.status(500).json({ message: 'Error creating cab', error: error.message });
  }
};