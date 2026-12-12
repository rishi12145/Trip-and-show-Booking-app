import express from 'express';
import sequelize from '../config/db.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import authMiddleware from '../middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const router = express.Router();

// Middleware to validate signup data
const validateSignupData = (req, res, next) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Invalid email format' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }
  req.validatedData = { name, email, password };
  next();
};

// Signup route
router.post('/signup', validateSignupData, async (req, res) => {
  const { name, email, password } = req.validatedData;
  let transaction;

  try {
    transaction = await sequelize.transaction();

    const existingUsers = await sequelize.query(
      'SELECT email FROM users WHERE email = ?',
      {
        replacements: [email.trim().toLowerCase()],
        type: sequelize.QueryTypes.SELECT,
        transaction,
      }
    );

    if (existingUsers.length > 0) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await sequelize.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      {
        replacements: [name, email.trim().toLowerCase(), hashedPassword],
        type: sequelize.QueryTypes.INSERT,
        transaction,
      }
    );

    const [lastUser] = await sequelize.query('SELECT LAST_INSERT_ID() as id', {
      type: sequelize.QueryTypes.SELECT,
      transaction,
    });

    await transaction.commit();

    const token = jwt.sign(
      { userId: lastUser.id, name, email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({ message: 'Signup successful', token, userId: lastUser.id });
  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Error during signup', error: error.message });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const users = await sequelize.query('SELECT * FROM users WHERE email = ?', {
      replacements: [email.trim().toLowerCase()],
      type: sequelize.QueryTypes.SELECT,
    });

    if (!users.length) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user.id, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({ message: 'Login successful', token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error during login', error: error.message });
  }
});

// Profile endpoint
router.get('/user/profile', authMiddleware, async (req, res) => {
  try {
    const email = req.user.email;
    const users = await sequelize.query('SELECT id, name, email FROM users WHERE email = ?', {
      replacements: [email.trim().toLowerCase()],
      type: sequelize.QueryTypes.SELECT,
    });

    if (!users.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];
    res.status(200).json({ name: user.name, email: user.email });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Error fetching profile', error: error.message });
  }
});

// Booking history
router.get('/user/bookings', authMiddleware, async (req, res) => {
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
          ELSE 'Unknown Item'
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
          ELSE b.price
        END as price
      FROM bookings b
      WHERE b.user_id = ?
      `,
      {
        replacements: [userId],
        type: sequelize.QueryTypes.SELECT,
      }
    );
    res.status(200).json(bookings);
  } catch (error) {
    console.error('Bookings fetch error:', error);
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
});

// Save booking route
router.post('/user/book', authMiddleware, async (req, res) => {
  try {
    const { type, itemId, noTickets, price } = req.body;
    if (!type || !itemId || !noTickets || !price) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const userId = req.user.userId;
    const [result] = await sequelize.query(
      'INSERT INTO bookings (userId, type, itemId, booking_date, no_tickets, price) VALUES (?, ?, ?, NOW(), ?, ?)',
      {
        replacements: [userId, type, itemId, noTickets, price],
        type: sequelize.QueryTypes.INSERT,
      }
    );
    res.status(201).json({ message: 'Booking saved successfully', bookingId: result.insertId });
  } catch (error) {
    console.error('Error saving booking:', error);
    res.status(500).json({ message: 'Error saving booking', error: error.message });
  }
});

// Fetch specific booking by ID
router.get('/user/bookings/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const bookingId = req.params.id;
    const [result] = await sequelize.query(
      'SELECT * FROM bookings WHERE id = ? AND userId = ?',
      {
        replacements: [bookingId, userId],
        type: sequelize.QueryTypes.SELECT,
      }
    );
    if (result.length > 0) {
      res.json(result[0]);
    } else {
      res.status(404).json({ message: 'Booking not found or unauthorized' });
    }
  } catch (error) {
    console.error('Error fetching booking by ID:', error);
    res.status(500).json({ message: 'Error fetching booking', error: error.message });
  }
});

export default router;