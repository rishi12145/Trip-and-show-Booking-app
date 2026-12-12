// routes/cabRoutes.js
import express from 'express';
import { getCabs, searchCabs, bookCab, createCab } from '../controllers/cabController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Cab from '../models/Cab.js';

const router = express.Router();

router.get('/', getCabs);
router.get('/search', searchCabs); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const cab = await Cab.findByPk(req.params.id);
    if (!cab) {
      return res.status(404).json({ message: 'Cab not found' });
    }
    res.json(cab);
  } catch (error) {
    console.error('Error fetching cab by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookCab);
router.post('/create', upload.single('image'), createCab);

export default router;