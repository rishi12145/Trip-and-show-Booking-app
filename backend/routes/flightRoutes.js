// routes/flightRoutes.js
import express from 'express';
import { getFlights, searchFlights, bookFlight, createFlight } from '../controllers/flightController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Flight from '../models/Flight.js';

const router = express.Router();

router.get('/', getFlights);
router.get('/search', searchFlights); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const flight = await Flight.findByPk(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json(flight);
  } catch (error) {
    console.error('Error fetching flight by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookFlight);
router.post('/create', upload.single('image'), createFlight);

export default router;