const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const authMiddleware = require('../middleware/authMiddleware');
const { 
    getAllUsers, 
    getUserById, 
    getCurrentUser,
    updateProfile, 
    updateProfileWithImage,
    changePassword,
    deleteUser,
    searchUsers
} = require('../controllers/userController');

// All routes require authentication
router.use(authMiddleware);

// Get all users
router.get('/users', getAllUsers);

// Search users
router.get('/users/search', searchUsers);

// Get current user
router.get('/me', getCurrentUser);

// Get user by ID
router.get('/user/:id', getUserById);

// Update profile (without image)
router.put('/update-profile', updateProfile);

// Update profile with image upload
router.put('/update-profile-with-image', upload.single('profilePic'), updateProfileWithImage);

// Change password
router.put('/change-password', changePassword);

// Delete user account
router.delete('/user/:id', deleteUser);

module.exports = router;