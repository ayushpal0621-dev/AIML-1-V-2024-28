const router = require('express').Router();
const attendance = require('../controllers/attendanceController');
const v = require('../middleware/validation');

router.post('/', v.validateBulkAttendance, attendance.saveBulk);
router.get('/', v.validateQuery, attendance.getAll);
router.get('/report', v.validateQuery, attendance.getReport);
router.get('/student/:id', v.validateId, v.validateQuery, attendance.getStudentReport);
router.get('/department/:id', v.validateId, v.validateQuery, attendance.getDepartmentReport);
router.put('/:id', v.validateId, v.validateStatus, attendance.update);

module.exports = router;
