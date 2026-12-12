// controllers/hotelController.js
import Hotel from '../models/Hotel.js';
import sequelize from '../config/db.js';
import { Op } from 'sequelize';

export const getHotels = async (req, res) => {
  try {
    const hotels = await Hotel.findAll({
      raw: true // This will return plain objects instead of Sequelize instances
    });
    // Clean up the logged data to show only relevant information
    const cleanHotels = hotels.map(hotel => ({
      id: hotel.id,
      name: hotel.name,
      location: hotel.location,
      price_per_night: hotel.price_per_night,
      rooms_available: hotel.rooms_available
    }));
    console.log('Fetched hotels:', cleanHotels);
    res.json(hotels);
  } catch (error) {
    console.error('Error fetching hotels:', error);
    res.status(500).json({ message: 'Error fetching hotels', error: error.message });
  }
};

export const searchHotels = async (req, res) => {
  const { location } = req.query;
  let queryOptions = { where: {} };

  if (location) {
    queryOptions.where.location = { [Op.like]: `%${location}%` };
  }

  try {
    const hotels = await Hotel.findAll(queryOptions);
    console.log('Search results:', hotels);
    res.json(hotels);
  } catch (error) {
    console.error('Error searching hotels:', error);
    res.status(500).json({ message: 'Error searching hotels', error: error.message });
  }
};

export const bookHotel = async (req, res) => {
  const { hotelId, noRooms, checkInDate, checkOutDate, guests } = req.body;
  const userId = req.user.userId;
  if (!hotelId || !noRooms || !checkInDate || !checkOutDate || !guests) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    // Fetch hotel details including price_per_night
    const [hotel] = await sequelize.query('SELECT price_per_night FROM hotels WHERE id = ?', {
      replacements: [hotelId],
      type: sequelize.QueryTypes.SELECT,
    });
    if (!hotel) {
      return res.status(404).json({ message: 'Hotel not found' });
    }

    // Calculate number of nights
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const numNights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    
    // Calculate total price
    const pricePerNight = parseFloat(hotel.price_per_night);
    const totalPrice = pricePerNight * numNights * parseInt(guests);

    // Store booking details with all necessary information
    const bookingDetails = {
      itemId: hotelId,
      itemType: 'hotel',
      checkInDate,
      checkOutDate,
      guests,
      price_per_night: pricePerNight,
      totalPrice,
      timestamp: new Date().toISOString()
    };

    // Insert booking after payment
    await sequelize.query(
      'INSERT INTO bookings (user_id, type, item_id, booking_date, no_tickets, price, check_in_date, check_out_date, guests) VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, ?)',
      {
        replacements: [userId, 'hotel', hotelId, noRooms, totalPrice, checkInDate, checkOutDate, guests],
      }
    );
    res.json({ message: 'Hotel booked successfully', bookingDetails });
  } catch (error) {
    console.error('Error booking hotel:', error);
    res.status(500).json({ message: 'Error booking hotel', error: error.message });
  }
};

export const createHotel = async (req, res) => {
  const { name, location, check_in, check_out, room_type, price_per_night, rooms_available } = req.body;
  const imagePath = req.file ? req.file.path : null;

  if (!name || !location || !check_in || !check_out || !room_type || !price_per_night || !rooms_available) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    await Hotel.create({
      name,
      location,
      check_in,
      check_out,
      room_type,
      price_per_night,
      rooms_available,
      image_path: imagePath,
    });
    res.json({ message: 'Hotel created successfully' });
  } catch (error) {
    console.error('Error creating hotel:', error);
    res.status(500).json({ message: 'Error creating hotel', error: error.message });
  }
};