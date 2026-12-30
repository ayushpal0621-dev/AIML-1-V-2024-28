const router = require('express').Router();
const departments = require('../controllers/departmentController');
const { validateId, validateDepartment } = require('../middleware/validation');

router.get('/', departments.getAll);
router.get('/:id', validateId, departments.getOne);
router.post('/', validateDepartment, departments.create);
router.put('/:id', validateId, validateDepartment, departments.update);
router.delete('/:id', validateId, departments.remove);

module.exports = router;
