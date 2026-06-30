const socketIO = require('socket.io')

const onlineUsers = new Map()

module.exports = (server) => {
    const io = socketIO(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    })

    io.on('connection', (socket) => {
        console.log('✅ Client connected:', socket.id)
        socket.on('join', (userId) => {
            onlineUsers.set(userId, socket.id)
            console.log('📌 User joined:', userId)
            console.log('👥 Online users:', Array.from(onlineUsers.keys()))
       
            io.emit('onlineUsers', Array.from(onlineUsers.keys()))
        })

        socket.on('sendMessage', (data) => {
            console.log('📨 New message:', data)
            
            const receiverSocketId = onlineUsers.get(data.receiver)
            console.log('Receiver socket:', receiverSocketId)
            
            if (receiverSocketId) {
                io.to(receiverSocketId).emit('receiveMessage', {
                    _id: Date.now(),
                    sender: data.sender,
                    receiver: data.receiver,
                    message: data.message,
                    createdAt: new Date().toISOString()
                })
                console.log('✅ REAL-TIME message sent to receiver')
            } else {
                console.log('❌ Receiver offline:', data.receiver)
            }
        })
        socket.on('typing', (data) => {
            const receiverSocketId = onlineUsers.get(data.receiver)
            if (receiverSocketId) {
                io.to(receiverSocketId).emit('userTyping', {
                    sender: data.sender,
                    isTyping: true
                })
            }
        })
        socket.on('stopTyping', (data) => {
            const receiverSocketId = onlineUsers.get(data.receiver)
            if (receiverSocketId) {
                io.to(receiverSocketId).emit('userTyping', {
                    sender: data.sender,
                    isTyping: false
                })
            }
        })
        socket.on('disconnect', () => {
            console.log('❌ Client disconnected:', socket.id)
            let removedUser = null
            for (let [userId, socketId] of onlineUsers.entries()) {
                if (socketId === socket.id) {
                    removedUser = userId
                    onlineUsers.delete(userId)
                    break
                }
            }
            if (removedUser) {
                console.log('📤 User removed:', removedUser)
                io.emit('onlineUsers', Array.from(onlineUsers.keys()))
            }
        })
    })

    return io
}