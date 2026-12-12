// routes/packageRoutes.js
import express from 'express';
import { getPackages, searchPackages, bookPackage, createPackage } from '../controllers/packageController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import upload from '../middleware/multer.js';
import Package from '../models/Package.js';

const router = express.Router();

router.get('/', getPackages);
router.get('/search', searchPackages); // Updated to match search method
router.get('/:id', async (req, res) => {
  try {
    const pkg = await Package.findByPk(req.params.id);
    if (!pkg) {
      return res.status(404).json({ message: 'Package not found' });
    }
    res.json(pkg);
  } catch (error) {
    console.error('Error fetching package by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.post('/book', authMiddleware, bookPackage);
router.post('/create', upload.single('image'), createPackage);

export default router;