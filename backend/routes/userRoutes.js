// routes/userRoutes.js
import express from 'express';
import User from '../models/User.js';
import sequelize from '../config/db.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import authMiddleware from '../middleware/authMiddleware.js';

dotenv.config();

const router = express.Router();

// GET all users (for admin or testing)
router.get('/', async (req, res) => {
  try {
    const users = await User.findAll();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST to create a new user (for admin use or testing, no password)
router.post('/create', async (req, res) => {
  const { name, email, mobile, dob } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  try {
    // Check if email already exists
    const [existingUsers] = await sequelize.query('SELECT * FROM users WHERE email = ?', {
      replacements: [email],
    });
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    // Insert user with default wallet and unverified status
    const [result] = await sequelize.query(
      'INSERT INTO users (name, email, mobile, dob, is_verified, wallet) VALUES (?, ?, ?, ?, 0, 200000.00)',
      { replacements: [name, email, mobile || null, dob || null] }
    );

    res.status(201).json({ message: 'User created successfully', userId: result.insertId });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Error creating user', error: error.message });
  }
});

// PUT to update user wallet balance
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { wallet } = req.body;

  if (wallet === undefined || isNaN(wallet)) {
    return res.status(400).json({ message: 'Valid wallet amount is required' });
  }

  try {
    const [updated] = await sequelize.query(
      'UPDATE users SET wallet = ? WHERE id = ?',
      { replacements: [wallet, id] }
    );
    if (updated[0] === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'Wallet updated successfully' });
  } catch (error) {
    console.error('Error updating wallet:', error);
    res.status(500).json({ message: 'Error updating wallet', error: error.message });
  }
});

// GET user profile (authenticated)
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const [users] = await sequelize.query('SELECT id, name, email, wallet FROM users WHERE id = ?', {
      replacements: [req.user.userId],
    });
    if (!users.length) return res.status(404).json({ message: 'User not found' });
    res.json(users[0]);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET booking history (authenticated)
router.get('/bookings', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const bookings = await sequelize.query(
      `
      SELECT b.id, b.type, b.itemId, b.no_tickets,
        CASE
          WHEN b.type = 'bus' THEN (SELECT bus_name FROM buses WHERE id = b.itemId)
          WHEN b.type = 'cab' THEN (SELECT cab_type FROM cabs WHERE id = b.itemId)
          WHEN b.type = 'concert' THEN (SELECT name FROM concerts WHERE id = b.itemId)
          WHEN b.type = 'movie' THEN (SELECT title FROM movies WHERE id = b.itemId)
          WHEN b.type = 'flight' THEN (SELECT airline_name FROM flights WHERE id = b.itemId)
          WHEN b.type = 'hotel' THEN (SELECT name FROM hotels WHERE id = b.itemId)
          WHEN b.type = 'package' THEN (SELECT title FROM packages WHERE id = b.itemId)
          WHEN b.type = 'sports' THEN (SELECT name FROM sports WHERE id = b.itemId)
        END as itemName,
        CASE
          WHEN b.type = 'bus' THEN (SELECT price FROM buses WHERE id = b.itemId)
          WHEN b.type = 'cab' THEN (SELECT price FROM cabs WHERE id = b.itemId)
          WHEN b.type = 'concert' THEN (SELECT price FROM concerts WHERE id = b.itemId)
          WHEN b.type = 'movie' THEN (SELECT price FROM movies WHERE id = b.itemId)
          WHEN b.type = 'flight' THEN (SELECT price FROM flights WHERE id = b.itemId)
          WHEN b.type = 'hotel' THEN (SELECT price_per_night FROM hotels WHERE id = b.itemId)
          WHEN b.type = 'package' THEN (SELECT price FROM packages WHERE id = b.itemId)
          WHEN b.type = 'sports' THEN (SELECT price FROM sports WHERE id = b.itemId)
        END as price
      FROM bookings b
      WHERE b.userId = ?
      `,
      {
        replacements: [userId],
        type: sequelize.QueryTypes.SELECT,
      }
    );
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;