import { io } from 'socket.io-client'

const SOCKET_URL = 'http://localhost:5000'
let socket = null

export const getSocket = () => {
    if (!socket) {
        socket = io(SOCKET_URL, {
            transports: ['websocket'],
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000
        })
        
        socket.on('connect', () => {
            console.log('🔌 Socket connected in Chat component')
        })
        
        socket.on('connect_error', (error) => {
            console.error('Socket connection error:', error)
        })
    }
    return socket
}

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect()
        socket = null
    }
}