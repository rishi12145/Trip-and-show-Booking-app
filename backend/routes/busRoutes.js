// routes/busRoutes.js
import express from 'express';
import { getBuses, searchBuses, bookBus, createBus } from '../controllers/busController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Bus from '../models/Bus.js';

const router = express.Router();

router.get('/', getBuses);
router.get('/search', searchBuses); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const bus = await Bus.findByPk(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }
    res.json(bus);
  } catch (error) {
    console.error('Error fetching bus by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookBus);
router.post('/create', upload.single('image'), createBus);

export default router;