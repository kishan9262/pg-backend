const Room = require('../models/Room');
const Bed = require('../models/Bed');

/**
 * @desc    Get all rooms
 * @route   GET /api/room
 * @access  Private
 */
const getAllRooms = async (req, res, next) => {
    try {
        const { pg_id } = req.query;
        const rooms = await Room.getAll(pg_id);

        res.status(200).json({
            success: true,
            count: rooms.length,
            data: rooms,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get single room
 * @route   GET /api/room/:id
 * @access  Private
 */
const getRoom = async (req, res, next) => {
    try {
        const room = await Room.getById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                error: 'Room not found',
            });
        }

        res.status(200).json({
            success: true,
            data: room,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create new room
 * @route   POST /api/room
 * @access  Private
 */
const createRoom = async (req, res, next) => {
    try {
        const { pg_id, room_number } = req.body;

        // Validate input
        if (!pg_id || !room_number) {
            return res.status(400).json({
                success: false,
                error: 'Please provide pg_id and room_number',
            });
        }

        const room = await Room.create({ pg_id, room_number });

        res.status(201).json({
            success: true,
            data: room,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update room
 * @route   PUT /api/room/:id
 * @access  Private
 */
const updateRoom = async (req, res, next) => {
    try {
        const { room_number } = req.body;

        if (!room_number) {
            return res.status(400).json({
                success: false,
                error: 'Please provide room_number',
            });
        }

        const updated = await Room.update(req.params.id, { room_number });

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Room not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Room updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete room
 * @route   DELETE /api/room/:id
 * @access  Private
 */
const deleteRoom = async (req, res, next) => {
    try {
        const deleted = await Room.delete(req.params.id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Room not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Room deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get all beds
 * @route   GET /api/bed
 * @access  Private
 */
const getAllBeds = async (req, res, next) => {
    try {
        const { room_id, pg_id, status } = req.query;
        const beds = await Bed.getAll({ room_id, pg_id, status });

        res.status(200).json({
            success: true,
            count: beds.length,
            data: beds,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get single bed
 * @route   GET /api/bed/:id
 * @access  Private
 */
const getBed = async (req, res, next) => {
    try {
        const bed = await Bed.getById(req.params.id);

        if (!bed) {
            return res.status(404).json({
                success: false,
                error: 'Bed not found',
            });
        }

        res.status(200).json({
            success: true,
            data: bed,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create new bed
 * @route   POST /api/bed
 * @access  Private
 */
const createBed = async (req, res, next) => {
    try {
        const { room_id, bed_number, rent, status } = req.body;

        // Validate input
        if (!room_id || !bed_number || !rent) {
            return res.status(400).json({
                success: false,
                error: 'Please provide room_id, bed_number, and rent',
            });
        }

        if (rent <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Rent must be greater than 0',
            });
        }

        const bed = await Bed.create({ room_id, bed_number, rent, status });

        res.status(201).json({
            success: true,
            data: bed,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update bed
 * @route   PUT /api/bed/:id
 * @access  Private
 */
const updateBed = async (req, res, next) => {
    try {
        const { bed_number, rent, status } = req.body;

        if (rent !== undefined && rent <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Rent must be greater than 0',
            });
        }

        if (status && !['vacant', 'occupied'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Status must be either vacant or occupied',
            });
        }

        const updated = await Bed.update(req.params.id, { bed_number, rent, status });

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Bed not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Bed updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete bed
 * @route   DELETE /api/bed/:id
 * @access  Private
 */
const deleteBed = async (req, res, next) => {
    try {
        const deleted = await Bed.delete(req.params.id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Bed not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Bed deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    // Room controllers
    getAllRooms,
    getRoom,
    createRoom,
    updateRoom,
    deleteRoom,
    // Bed controllers
    getAllBeds,
    getBed,
    createBed,
    updateBed,
    deleteBed,
};
