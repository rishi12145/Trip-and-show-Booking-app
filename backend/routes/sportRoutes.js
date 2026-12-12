// routes/sportRoutes.js
import express from 'express';
import { getSports, searchSports, bookSport, createSport } from '../controllers/sportController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Sport from '../models/Sport.js';

const router = express.Router();

router.get('/', getSports);
router.get('/search', searchSports); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const sport = await Sport.findByPk(req.params.id);
    if (!sport) {
      return res.status(404).json({ message: 'Sport event not found' });
    }
    res.json(sport);
  } catch (error) {
    console.error('Error fetching sport by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookSport);
router.post('/create', upload.single('image'), createSport);

export default router;