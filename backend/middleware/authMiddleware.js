// middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const authMiddleware = (req, res, next) => {
  // Extract token from Authorization header
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    console.error('No token provided for request:', req.originalUrl);
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach decoded user info (userId, name, email) to request object
    console.log('Token verified for user:', decoded.userId);
    next(); // Proceed to the next middleware or route handler
  } catch (err) {
    console.error('Invalid token for request:', req.originalUrl, err.message);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export default authMiddleware;