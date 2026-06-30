const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Register new user
exports.register = async (req, res) => {
    try {
        console.log('📝 Register body:', req.body);
        
        const { name, email, password } = req.body;
        
        // Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields (name, email, password) are required' 
            });
        }
        
        // Validate email format
        const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please enter a valid email address' 
            });
        }
        
        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password must be at least 6 characters long' 
            });
        }
        
        // Check if user already exists (by email)
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                message: 'User already exists with this email. Please login.' 
            });
        }
        
        // Create new user (password will be hashed by pre-save hook)
       const hashedPassword = await bcrypt.hash(password, 10);

const user = new User({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword
});

await user.save();
        
        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id }, 
            process.env.JWT_SECRET || 'mysecretkey123', 
            { expiresIn: '7d' }
        );
        
        // Return user data (excluding password)
        const userData = user.getPublicProfile ? user.getPublicProfile() : {
            _id: user._id,
            name: user.name,
            email: user.email,
            bio: user.bio || '',
            profilePicture: user.profilePicture || '',
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        };
        
        res.status(201).json({
            success: true,
            message: 'Registered successfully',
            token,
            user: userData
        });
        
    } catch (error) {
        console.error('Register error:', error);
        
        // Handle duplicate key error (MongoDB error code 11000)
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already registered. Please use a different email.' 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: error.message || 'Registration failed. Please try again.' 
        });
    }
};

// Login user
exports.login = async (req, res) => {
    try {
        console.log('🔐 Login body:', req.body);
        
        const { email, password } = req.body;
        
        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }
        
        // Find user by email
        const user = await User.findOne({ email: email.toLowerCase() });
        console.log('User found:', user ? 'Yes' : 'No');
        
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }
        
        // Compare password using the model method
        let isMatch;
        if (user.comparePassword) {
            isMatch = await user.comparePassword(password);
        } else {
            // Fallback to bcrypt directly if method doesn't exist
            isMatch = await bcrypt.compare(password, user.password);
        }
        
        console.log('Password match:', isMatch ? 'Yes' : 'No');
        
        if (!isMatch) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }
        
        // Update last seen
        if (user.updateLastSeen) {
            await user.updateLastSeen();
        }
        
        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id }, 
            process.env.JWT_SECRET || 'mysecretkey123', 
            { expiresIn: '7d' }
        );
        
        // Return user data (excluding password)
        const userData = user.getPublicProfile ? user.getPublicProfile() : {
            _id: user._id,
            name: user.name,
            email: user.email,
            bio: user.bio || '',
            profilePicture: user.profilePicture || '',
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        };
        
        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: userData
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message || 'Login failed. Please try again.' 
        });
    }
};

// Get current user profile
exports.getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        res.json({
            success: true,
            user: user
        });
        
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Get user by ID
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        res.json({
            success: true,
            user: user
        });
        
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Update user profile
exports.updateProfile = async (req, res) => {
    try {
        const { name, email, bio } = req.body;
        const userId = req.userId;
        
        // Check if email already exists (if email is being changed)
        if (email) {
            const existingUser = await User.findOne({ 
                email: email.toLowerCase(), 
                _id: { $ne: userId } 
            });
            
            if (existingUser) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Email already in use by another account' 
                });
            }
        }
        
        // Prepare update data
        const updateData = {};
        if (name) updateData.name = name.trim();
        if (email) updateData.email = email.toLowerCase().trim();
        if (bio !== undefined) updateData.bio = bio;
        
        // Update user
        const user = await User.findByIdAndUpdate(
            userId, 
            updateData, 
            { new: true, runValidators: true }
        ).select('-password');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: user
        });
        
    } catch (error) {
        console.error('Update profile error:', error);
        
        // Handle duplicate key error
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already in use' 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Update profile with image
exports.updateProfileWithImage = async (req, res) => {
    try {
        const { name, email, bio } = req.body;
        const userId = req.userId;
        
        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Check if email already exists (if email is being changed)
        if (email && email !== user.email) {
            const existingUser = await User.findOne({ 
                email: email.toLowerCase(), 
                _id: { $ne: userId } 
            });
            
            if (existingUser) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Email already in use by another account' 
                });
            }
        }
        
        // Prepare update data
        const updateData = {};
        if (name) updateData.name = name.trim();
        if (email) updateData.email = email.toLowerCase().trim();
        if (bio !== undefined) updateData.bio = bio;
        
        // Update profile picture if uploaded
        if (req.file) {
            updateData.profilePicture = `/uploads/profiles/${req.file.filename}`;
        }
        
        // Update user
        const updatedUser = await User.findByIdAndUpdate(
            userId, 
            updateData, 
            { new: true, runValidators: true }
        ).select('-password');
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: updatedUser
        });
        
    } catch (error) {
        console.error('Update profile with image error:', error);
        
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already in use' 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Change password
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.userId;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ 
                success: false, 
                message: 'Current password and new password are required' 
            });
        }
        
        if (newPassword.length < 6) {
            return res.status(400).json({ 
                success: false, 
                message: 'New password must be at least 6 characters long' 
            });
        }
        
        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Check current password
        let isMatch;
        if (user.comparePassword) {
            isMatch = await user.comparePassword(currentPassword);
        } else {
            isMatch = await bcrypt.compare(currentPassword, user.password);
        }
        
        if (!isMatch) {
            return res.status(400).json({ 
                success: false, 
                message: 'Current password is incorrect' 
            });
        }
        
        // Hash and set new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();
        
        res.json({
            success: true,
            message: 'Password changed successfully'
        });
        
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Delete user account
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Check if user is deleting their own account
        if (req.params.id !== req.userId) {
            return res.status(403).json({ 
                success: false, 
                message: 'You can only delete your own account' 
            });
        }
        
        await User.findByIdAndDelete(req.params.id);
        
        res.json({
            success: true,
            message: 'Account deleted successfully'
        });
        
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

// Logout (invalidate token on client side)
exports.logout = async (req, res) => {
    try {
        // Update user's online status
        if (req.userId) {
            await User.findByIdAndUpdate(req.userId, { 
                isOnline: false,
                lastSeen: new Date()
            });
        }
        
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
        
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};