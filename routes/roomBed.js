const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getAllRooms,
    getRoom,
    createRoom,
    updateRoom,
    deleteRoom,
    getAllBeds,
    getBed,
    createBed,
    updateBed,
    deleteBed,
} = require('../controllers/roomController');

// All routes are protected
router.use(protect);

// Room routes
router.route('/room').get(getAllRooms).post(createRoom);

router.route('/room/:id').get(getRoom).put(updateRoom).delete(deleteRoom);

// Bed routes
router.route('/bed').get(getAllBeds).post(createBed);

router.route('/bed/:id').get(getBed).put(updateBed).delete(deleteBed);

module.exports = router;
