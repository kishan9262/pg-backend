const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getAllTenants, getTenant, createTenant, updateTenant, deleteTenant, getTenantStats } = require('../controllers/tenantController');

// All routes are protected
router.use(protect);

// Statistics route (must be before /:id)
router.get('/stats', getTenantStats);

// Standard CRUD routes
router.route('/').get(getAllTenants).post(createTenant);

router.route('/:id').get(getTenant).put(updateTenant).delete(deleteTenant);

module.exports = router;
