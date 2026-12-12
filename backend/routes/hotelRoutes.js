// routes/hotelRoutes.js
import express from 'express';
import { getHotels, searchHotels, bookHotel, createHotel } from '../controllers/hotelController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Hotel from '../models/Hotel.js';

const router = express.Router();

router.get('/', getHotels);
router.get('/search', searchHotels); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const hotel = await Hotel.findByPk(req.params.id);
    if (!hotel) {
      return res.status(404).json({ message: 'Hotel not found' });
    }
    res.json(hotel);
  } catch (error) {
    console.error('Error fetching hotel by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookHotel);
router.post('/create', upload.single('image'), createHotel);

export default router;