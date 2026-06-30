import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './ProfileModal.css';

export default function ProfileModal({ isOpen, onClose, onProfileUpdate }) {
    const [user, setUser] = useState(null);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [profilePic, setProfilePic] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [loading, setLoading] = useState(false);

    // Fetch current user data
    useEffect(() => {
        if (isOpen) {
            fetchUserData();
        }
    }, [isOpen]);

    


    const fetchUserData = async () => {
    try {
        const res = await api.get('/me');

        setUser(res.data.user);
        setName(res.data.user.name);
        setEmail(res.data.user.email);

        if (res.data.user.profilePicture) {
            setPreviewUrl(
                `http://localhost:5000${res.data.user.profilePicture}`
            );
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        toast.error('Failed to load user data');
    }
};



    // Handle profile picture change
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setProfilePic(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewUrl(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    // Update profile
    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('email', email);
            if (profilePic) {
                formData.append('profilePic', profilePic);
            }

            const res = await api.put('/update-profile-with-image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (res.data.success) {
                toast.success('Profile updated successfully!');
                localStorage.setItem('chat-user', JSON.stringify(res.data.user));
                if (onProfileUpdate) onProfileUpdate(res.data.user);
                onClose();
            }
        } catch (error) {
            console.error('Update error:', error);
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Profile Settings</h2>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleUpdateProfile}>
                        {/* Profile Picture */}
                        <div className="form-group">
                            <label>Profile Picture</label>
                            <div className="profile-pic-container">
                                <img 
                                    src={previewUrl || 'https://via.placeholder.com/100'} 
                                    alt="Profile" 
                                    className="profile-preview"
                                />
                                <input 
                                    type="file" 
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    id="profilePic"
                                    style={{ display: 'none' }}
                                />
                                <button 
                                    type="button" 
                                    className="upload-btn"
                                    onClick={() => document.getElementById('profilePic').click()}
                                >
                                    Choose File
                                </button>
                            </div>
                        </div>

                        {/* Name */}
                        <div className="form-group">
                            <label>Name</label>
                            <input 
                                type="text" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        {/* Email */}
                        <div className="form-group">
                            <label>Email</label>
                            <input 
                                type="email" 
                                value={email} 
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" className="update-btn" disabled={loading}>
                            {loading ? 'Updating...' : 'Update Profile'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}