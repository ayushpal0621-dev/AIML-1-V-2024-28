const router = require('express').Router();
const dashboard = require('../controllers/dashboardController');
const { validateQuery } = require('../middleware/validation');

router.get('/stats', validateQuery, dashboard.getStats);
router.get('/departments', dashboard.getDepartments);
router.get('/recent-students', dashboard.getRecentStudents);

module.exports = router;
