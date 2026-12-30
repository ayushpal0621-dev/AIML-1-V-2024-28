const router = require('express').Router();
const students = require('../controllers/studentController');
const { validateId, validateQuery, validateStudent } = require('../middleware/validation');

router.get('/', validateQuery, students.getAll);
router.get('/:id', validateId, students.getOne);
router.post('/', validateStudent, students.create);
router.put('/:id', validateId, validateStudent, students.update);
router.delete('/:id', validateId, students.remove);

module.exports = router;
