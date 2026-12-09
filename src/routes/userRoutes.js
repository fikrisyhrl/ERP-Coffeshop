const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

// Route Autentikasi (Publik)
router.post('/login', userController.login);
router.post('/register', userController.register);

// Route Seed & Manajemen Pengguna (Terlindungi: Khusus Role MANAGER)
router.post('/seed', authenticate, authorizeRoles('MANAGER'), async (req, res, next) => {
  try {
    const users = await userController.seedDefaultUsers();
    res.json({ success: true, message: 'Default 4 User berhasil di-seed!', data: users });
  } catch (err) {
    next(err);
  }
});

// Route Manajemen Pengguna (CRUD Lengkap: Create, Read, Update, Delete)
router.get('/', authenticate, authorizeRoles('MANAGER'), userController.getAllUsers);
router.get('/:id', authenticate, authorizeRoles('MANAGER'), userController.getUserById);
router.post('/', authenticate, authorizeRoles('MANAGER'), userController.createUser);
router.put('/:id', authenticate, authorizeRoles('MANAGER'), userController.updateUser);
router.delete('/:id', authenticate, authorizeRoles('MANAGER'), userController.deleteUser);

module.exports = router;
