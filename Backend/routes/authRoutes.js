const express = require('express');
const { 
    register, 
    login, 
    getCurrentUser, 
    getUserById,
    updateProfile,
    updateProfileWithImage,
    changePassword,
    deleteUser,
    logout
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

const router = express.Router();

// ========== PUBLIC ROUTES (No authentication required) ==========
router.post('/register', register);
router.post('/login', login);

// ========== PROTECTED ROUTES (Authentication required) ==========
// Apply auth middleware to all routes below
router.use(authMiddleware);

// User profile routes
router.get('/me', getCurrentUser);
router.get('/user/:id', getUserById);

// Profile update routes
router.put('/update-profile', updateProfile);
router.put('/update-profile-with-image', upload.single('profilePic'), updateProfileWithImage);

// Password management
router.put('/change-password', changePassword);

// Account management
router.delete('/user/:id', deleteUser);
router.post('/logout', logout);

module.exports = router;