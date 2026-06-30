import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../utils/api'
import { io } from 'socket.io-client'
import ProfileModal from './ProfileModal'
import './style.css'

export default function Dashboard() {
    const [users, setUsers] = useState([])
    const [selectedUser, setSelectedUser] = useState(null)
    const [onlineUsers, setOnlineUsers] = useState([])
    const [messages, setMessages] = useState([])
    const [newMessage, setNewMessage] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
    const [currentUserData, setCurrentUserData] = useState(null)
    const [searchQuery, setSearchQuery] = useState('')
    const messagesEndRef = useRef(null)
    const navigate = useNavigate()
    const currentUser = JSON.parse(localStorage.getItem('chat-user'))
    const socketRef = useRef(null)
    const messageIdsRef = useRef(new Set())

    // Array of colors for avatars
    const avatarColors = [
        '#075E54', '#128C7E', '#25D366', '#34B7F1', 
        '#E91E63', '#9C27B0', '#FF9800', '#F44336',
        '#00BCD4', '#4CAF50', '#8BC34A', '#FFC107'
    ]

    // Get color based on user name
    const getAvatarColor = (name) => {
        if (!name) return avatarColors[0]
        const index = name.charCodeAt(0) % avatarColors.length
        return avatarColors[index]
    }

    // Get initial letter for avatar
    const getInitial = (name) => {
        if (!name) return '?'
        return name.charAt(0).toUpperCase()
    }

    // Get profile picture URL or return null for default avatar
    const getProfilePicUrl = (user) => {
        if (!user) return null
        const picPath = user.profilePicture || user.profilePic || ''
        if (picPath && picPath !== '') {
            if (picPath.startsWith('/uploads/')) {
                return `http://localhost:5000${picPath}`
            } else if (picPath.startsWith('uploads/')) {
                return `http://localhost:5000/${picPath}`
            } else {
                return `http://localhost:5000/uploads/${picPath}`
            }
        }
        return null
    }

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users')
            setUsers(res.data)
        } catch (err) {
            console.error('Fetch error:', err)
        }
    }

    const fetchMessages = async () => {
        if (!selectedUser) return
        try {
            const res = await api.get(`/getMessage/${currentUser._id}/${selectedUser._id}`)
            setMessages(res.data)
            messageIdsRef.current.clear()
        } catch (err) {
            console.error('Messages error:', err)
        }
    }

    useEffect(() => {
        if (!currentUser) {
            navigate('/login')
            return
        }
        setCurrentUserData(currentUser)
        fetchUsers()
    }, [])

    useEffect(() => {
        if (!currentUser) return

        const socket = io('http://localhost:5000', {
            transports: ['websocket'],
            reconnection: true
        })
        socketRef.current = socket

        socket.on('connect', () => {
            console.log('✅ Socket connected')
            socket.emit('join', currentUser._id)
        })

        socket.on('onlineUsers', (list) => {
            setOnlineUsers(list)
        })

        socket.on('receiveMessage', (data) => {
            console.log('📩 Message received:', data)
            
            const messageExists = messages.some(m => m._id === data._id)
            if (messageExists) return
            
            if (selectedUser && data.sender === selectedUser._id) {
                setMessages(prev => [...prev, data])
            }
        })

        socket.on('userTyping', ({ sender, isTyping }) => {
            if (selectedUser && sender === selectedUser._id) {
                setIsTyping(isTyping)
                setTimeout(() => setIsTyping(false), 1500)
            }
        })

        return () => {
            socket.disconnect()
        }
    }, [selectedUser, messages])

    useEffect(() => {
        if (selectedUser) {
            fetchMessages()
            setIsTyping(false)
        }
    }, [selectedUser])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const sendMessage = async (e) => {
        e.preventDefault()
        if (!newMessage.trim() || !selectedUser) return

        const messageText = newMessage.trim()
        setNewMessage('')

        const msgData = {
            sender: currentUser._id,
            receiver: selectedUser._id,
            message: messageText
        }

        const uniqueId = `${Date.now()}_${Math.random()}`
        
        if (messageIdsRef.current.has(uniqueId)) return
        messageIdsRef.current.add(uniqueId)

        const tempMessage = {
            ...msgData,
            _id: uniqueId,
            createdAt: new Date().toISOString()
        }
        setMessages(prev => [...prev, tempMessage])

        if (socketRef.current) {
            socketRef.current.emit('sendMessage', msgData)
        }

        try {
            const res = await api.post('/sendMessage', msgData)
            setMessages(prev => prev.map(m => 
                m._id === uniqueId ? res.data : m
            ))
        } catch (err) {
            console.error('Save error:', err)
            setMessages(prev => prev.filter(m => m._id !== uniqueId))
            toast.error('Failed to send message')
        }
        
        setTimeout(() => {
            messageIdsRef.current.delete(uniqueId)
        }, 1000)
    }

    const handleTyping = () => {
        if (selectedUser && socketRef.current) {
            socketRef.current.emit('typing', {
                sender: currentUser._id,
                receiver: selectedUser._id
            })
            
            clearTimeout(window.typingTimeout)
            window.typingTimeout = setTimeout(() => {
                socketRef.current?.emit('stopTyping', {
                    sender: currentUser._id,
                    receiver: selectedUser._id
                })
            }, 1000)
        }
    }

    const formatTime = (date) => {
        if (!date) return ''
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const logout = () => {
        localStorage.removeItem('chat-user')
        localStorage.removeItem('chat-token')
        if (socketRef.current) socketRef.current.disconnect()
        navigate('/login')
    }

    const openProfileModal = () => {
        setIsProfileModalOpen(true)
    }

    const handleProfileUpdate = (updatedUser) => {
        setCurrentUserData(updatedUser)
        localStorage.setItem('chat-user', JSON.stringify(updatedUser))
        fetchUsers()
        toast.success('Profile updated!')
    }

    // Filter users by search query
    const filteredUsers = users.filter(u => {
        if (u._id === currentUser?._id) return false
        if (searchQuery && !u.name.toLowerCase().includes(searchQuery.toLowerCase())) return false
        return true
    })

    // Avatar component
    const Avatar = ({ user, size = 'medium', onClick }) => {
        const profilePicUrl = getProfilePicUrl(user)
        const initial = getInitial(user.name)
        const bgColor = getAvatarColor(user.name)
        
        const sizeClass = size === 'small' ? 'avatar-small' : size === 'large' ? 'avatar-large' : 'avatar-medium'
        
        if (profilePicUrl) {
            return (
                <img 
                    src={profilePicUrl}
                    alt={user.name}
                    className={`avatar-img ${sizeClass}`}
                    onClick={onClick}
                    onError={(e) => {
                        e.target.style.display = 'none'
                        e.target.nextSibling.style.display = 'flex'
                    }}
                />
            )
        }
        
        return (
            <div 
                className={`avatar-initial ${sizeClass}`}
                style={{ backgroundColor: bgColor }}
                onClick={onClick}
            >
                {initial}
            </div>
        )
    }

    return (
        <div className="dashboard-container">
            <div className="sidebar">
                <div className="sidebar-header">
                    <div className="profile-section" onClick={openProfileModal}>
                        <Avatar user={currentUserData || currentUser} size="medium" />
                        <div className="profile-info">
                            <h4>{currentUserData?.name || currentUser?.name || 'User'}</h4>
                            <span className="online-status">Online</span>
                        </div>
                    </div>
                    {/* Settings Icon */}
                    <div className="settings-icon" onClick={openProfileModal}>
                        <i className="fas fa-cog"></i>
                    </div>
                </div>
                
                {/* Search Bar with Search Icon */}
                <div className="search-container">
                    <div className="search-box">
                        <span className="search-icon">🔍</span>
                        <input 
                            type="text" 
                            placeholder="Enter name to search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <div className="users-list">
                    {filteredUsers.length === 0 ? (
                        <p style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                            No users found
                        </p>
                    ) : (
                        filteredUsers.map(user => (
                            <div
                                key={user._id}
                                className={`user-item ${selectedUser?._id === user._id ? 'selected' : ''}`}
                                onClick={() => setSelectedUser(user)}
                            >
                                <Avatar user={user} size="medium" />
                                <div className="user-info">
                                    <h4>{user.name}</h4>
                                    <p className={onlineUsers.includes(user._id) ? 'online' : 'offline'}>
                                        {onlineUsers.includes(user._id) ? 'Online' : 'Offline'}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                <button className="logout-btn" onClick={logout}>
                    <i className="fas fa-sign-out-alt"></i> Logout
                </button>
            </div>

            <div className="chat-window">
                {selectedUser ? (
                    <>
                        <div className="chat-header">
                            <div className="selected-user">
                                <Avatar user={selectedUser} size="small" />
                                <div className="user-details">
                                    <p className="name">{selectedUser.name}</p>
                                    <p className={isTyping ? 'typing-text' : (onlineUsers.includes(selectedUser._id) ? 'online' : 'offline')}>
                                        {isTyping ? 'Typing...' : (onlineUsers.includes(selectedUser._id) ? 'Online' : 'Offline')}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="messages-container">
                            {messages.length === 0 ? (
                                <p className="no-messages">No messages yet. Send a message!</p>
                            ) : (
                                messages.map((msg, i) => {
                                    const isSentByMe = msg.sender === currentUser._id
                                    return (
                                        <div
                                            key={msg._id || i}
                                            className={`message ${isSentByMe ? 'sent' : 'received'}`}
                                        >
                                            {msg.message}
                                            <div className="message-time">{formatTime(msg.createdAt)}</div>
                                        </div>
                                    )
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <form className="message-input" onSubmit={sendMessage}>
                            <input
                                type="text"
                                placeholder="Type a message..."
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyUp={handleTyping}
                            />
                            <button type="submit" className="send-btn">
                                <span className="send-icon">➤</span>
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="empty-chat">
                        <h3>Welcome to Live Chat App</h3>
                        <p>Select a user to start chatting</p>
                    </div>
                )}
            </div>

            <ProfileModal 
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
                onProfileUpdate={handleProfileUpdate}
            />
        </div>
    )
}