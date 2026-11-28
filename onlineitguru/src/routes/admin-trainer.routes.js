const express = require('express');
const trainerController = require('../controllers/trainer.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin', 'content_creator'));

router.get('/', trainerController.listAdminTrainers);
router.post('/', trainerController.createTrainer);
router.get('/:id', trainerController.getTrainerById);
router.put('/:id', trainerController.updateTrainer);
router.delete('/:id', trainerController.deleteTrainer);

module.exports = router;
