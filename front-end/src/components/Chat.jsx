import { useEffect, useState, useRef, useCallback } from 'react'
import api from '../utils/api'
import { getSocket } from '../services/socket'

export default function Chat({ selectedUser, currentUser }) {
    const [messages, setMessages] = useState([])
    const [newMessage, setNewMessage] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const [userTyping, setUserTyping] = useState(false)
    const messagesEndRef = useRef(null)
    const socket = getSocket()
    const typingTimeoutRef = useRef(null)
    const isMounted = useRef(true)

    // Default profile picture
    const defaultProfilePic = 'https://via.placeholder.com/40/075E54/white?text=?'

    // Get profile picture URL
    const getProfilePicUrl = useCallback((user) => {
        if (!user) return defaultProfilePic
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
        return defaultProfilePic
    }, [])

    // Fetch messages
    const fetchMessages = useCallback(async () => {
        if (!selectedUser || !currentUser) return
        try {
            const res = await api.get(`/getMessage/${currentUser._id}/${selectedUser._id}`)
            if (isMounted.current) {
                setMessages(res.data)
            }
        } catch (err) {
            console.error('Fetch messages error:', err)
        }
    }, [selectedUser, currentUser])

    // Setup socket listeners
    useEffect(() => {
        if (!selectedUser || !socket) return

        fetchMessages()

        // Socket event handlers
        const handleReceiveMessage = (data) => {
            console.log('Received message:', data)
            if (isMounted.current && (data.sender === selectedUser._id || data.receiver === selectedUser._id)) {
                setMessages(prev => {
                    // Avoid duplicates
                    if (prev.some(m => m._id === data._id)) return prev
                    return [...prev, data]
                })
            }
        }

        const handleUserTyping = ({ sender, isTyping: typing }) => {
            console.log('Typing status:', sender, typing)
            if (isMounted.current && sender === selectedUser._id) {
                setUserTyping(typing)
            }
        }

        const handleMessageSent = (data) => {
            console.log('Message sent confirmation:', data)
        }

        // Register listeners
        socket.on('receiveMessage', handleReceiveMessage)
        socket.on('userTyping', handleUserTyping)
        socket.on('messageSent', handleMessageSent)

        // Cleanup
        return () => {
            socket.off('receiveMessage', handleReceiveMessage)
            socket.off('userTyping', handleUserTyping)
            socket.off('messageSent', handleMessageSent)
        }
    }, [selectedUser, socket, fetchMessages])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            isMounted.current = false
        }
    }, [])

    // Scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const sendMessage = async (e) => {
        e.preventDefault()
        if (!newMessage.trim() || !selectedUser || !currentUser) return

        const messageText = newMessage.trim()
        setNewMessage('')

        const msgData = {
            sender: currentUser._id,
            receiver: selectedUser._id,
            message: messageText
        }

        // Add temp message
        const tempId = Date.now()
        const tempMessage = {
            ...msgData,
            _id: tempId,
            createdAt: new Date().toISOString()
        }
        setMessages(prev => [...prev, tempMessage])

        // Emit via socket
        if (socket) {
            socket.emit('sendMessage', msgData)
        }

        // Save to database
        try {
            const res = await api.post('/sendMessage', msgData)
            // Replace temp message with real one
            setMessages(prev => prev.map(m => 
                m._id === tempId ? res.data : m
            ))
        } catch (err) {
            console.error('Send message error:', err)
            // Remove temp message on error
            setMessages(prev => prev.filter(m => m._id !== tempId))
        }
    }

    const handleTypingStart = () => {
        if (!isTyping && socket && selectedUser && currentUser) {
            setIsTyping(true)
            console.log('Emitting typing start')
            socket.emit('typing', {
                sender: currentUser._id,
                receiver: selectedUser._id
            })

            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)

            typingTimeoutRef.current = setTimeout(() => {
                handleTypingStop()
            }, 1000)
        }
    }

    const handleTypingStop = () => {
        if (isTyping && socket && selectedUser && currentUser) {
            setIsTyping(false)
            console.log('Emitting typing stop')
            socket.emit('stopTyping', {
                sender: currentUser._id,
                receiver: selectedUser._id
            })
        }
    }

    const formatTime = (date) => {
        if (!date) return ''
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    if (!selectedUser) return null

    return (
        <>
            <div className="chat-header">
                <div className="selected-user">
                    <img 
                        src={getProfilePicUrl(selectedUser)}
                        alt={selectedUser.name}
                        className="user-avatar-img small"
                        onError={(e) => {
                            e.target.src = defaultProfilePic
                        }}
                    />
                    <div className="user-details">
                        <p className="name">{selectedUser.name}</p>
                        <p className="status-text">
                            {userTyping ? (
                                <span className="typing-text">Typing...</span>
                            ) : (
                                <span>Online</span>
                            )}
                        </p>
                    </div>
                </div>
            </div>

            <div className="messages-container">
                {messages.length === 0 ? (
                    <p className="no-messages">No messages yet. Send a message!</p>
                ) : (
                    messages.map((msg, idx) => {
                        const isSentByMe = msg.sender === currentUser?._id || msg.sender?._id === currentUser?._id
                        return (
                            <div
                                key={msg._id || idx}
                                className={`message ${isSentByMe ? 'sent' : 'received'}`}
                            >
                                <div className="message-text">{msg.message}</div>
                                <div className="message-time">{formatTime(msg.createdAt)}</div>
                            </div>
                        )
                    })
                )}
                {userTyping && (
                    <div className="typing-indicator">
                        {selectedUser.name} is typing...
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form className="message-input" onSubmit={sendMessage}>
                <input
                    type="text"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleTypingStart}
                    onBlur={handleTypingStop}
                />
                <button type="submit">Send</button>
            </form>
        </>
    )
}