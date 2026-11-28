const express = require('express');

const userController = require('../controllers/user.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema
} = require('../validators/user.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', userController.listUsers);
router.get('/:id', validateRequest(userIdParamSchema, 'params'), userController.getUserById);
router.post('/', validateRequest(createUserSchema), userController.createUser);
router.patch(
  '/:id',
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(updateUserSchema),
  userController.updateUser
);
router.delete('/:id', validateRequest(userIdParamSchema, 'params'), userController.deleteUser);

module.exports = router;
