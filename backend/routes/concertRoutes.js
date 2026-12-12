// routes/concertRoutes.js
import express from 'express';
import { getConcerts, searchConcerts, bookConcert, createConcert } from '../controllers/concertController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Concert from '../models/Concert.js';

const router = express.Router();

router.get('/', getConcerts);
router.get('/search', searchConcerts); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const concert = await Concert.findByPk(req.params.id);
    if (!concert) {
      return res.status(404).json({ message: 'Concert not found' });
    }
    res.json(concert);
  } catch (error) {
    console.error('Error fetching concert by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookConcert);
router.post('/create', upload.single('image'), createConcert);

export default router;