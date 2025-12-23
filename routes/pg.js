const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getAllPGs,
    getPG,
    createPG,
    updatePG,
    deletePG,
    getPGStats,
    getPGHierarchy,
    getDashboardStats,
} = require('../controllers/pgController');

// All routes are protected
router.use(protect);

// Dashboard stats (special route - must be before /:id)
router.get('/dashboard/stats', getDashboardStats);

// Standard CRUD routes
router.route('/').get(getAllPGs).post(createPG);

router.route('/:id').get(getPG).put(updatePG).delete(deletePG);

// PG statistics
router.get('/:id/stats', getPGStats);

// PG hierarchy (rooms and beds)
router.get('/:id/hierarchy', getPGHierarchy);

module.exports = router;
