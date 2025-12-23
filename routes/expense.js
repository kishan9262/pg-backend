const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getAllExpenses,
    getExpense,
    createExpense,
    updateExpense,
    deleteExpense,
    getExpenseStats,
    getMonthlyBreakdown,
} = require('../controllers/expenseController');

// All routes are protected
router.use(protect);

// Statistics routes (must be before /:id)
router.get('/stats', getExpenseStats);
router.get('/monthly/:year', getMonthlyBreakdown);

// Standard CRUD routes
router.route('/').get(getAllExpenses).post(createExpense);

router.route('/:id').get(getExpense).put(updateExpense).delete(deleteExpense);

module.exports = router;
