// routes/movieRoutes.js
import express from 'express';
import { getMovies, searchMovies, bookMovie, createMovie } from '../controllers/movieController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Movie from '../models/Movie.js';

const router = express.Router();

router.get('/', getMovies);
router.get('/search', searchMovies); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    res.json(movie);
  } catch (error) {
    console.error('Error fetching movie by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookMovie);
router.post('/create', upload.single('image'), createMovie);

export default router;