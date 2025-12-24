const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getAllDeposits,
    getDepositByTenant,
    getTenantSummary,
    createDeposit,
    updateDeposit,
    deleteDeposit,
    getDepositStats,
    addDepositPayment,
    getPaymentHistory,
} = require('../controllers/depositController');

// All routes are protected
router.use(protect);

// Statistics route (must be before patterns with params)
router.get('/stats', getDepositStats);

// Summary route for tenant (must be before generic tenant/:tenantId)
router.get('/summary/:tenantId', getTenantSummary);

// Payment routes
router.post('/payment', addDepositPayment);
router.get('/payment/:tenantId', getPaymentHistory);

// Tenant-specific deposit routes
router.route('/tenant/:tenantId').get(getDepositByTenant).put(updateDeposit).delete(deleteDeposit);

// Standard CRUD routes
router.route('/').get(getAllDeposits).post(createDeposit);

module.exports = router;
