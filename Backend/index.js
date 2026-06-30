require('dotenv').config();
const express = require('express')
const cors = require('cors')
const http = require('http')
const path = require('path')
const connectDB = require('./utils/db')
const socketServer = require('./socket/socket')

// Import routes
const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoute')
const chatRoutes = require('./routes/chatRoutes')

const app = express()

// CORS configuration
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Requested-With', 'Authorization']
}))

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Connect to database
connectDB()

// Routes
app.use('/api/auth', authRoutes)
app.use('/api', userRoutes)
app.use('/api', chatRoutes)

// Test route
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'Server is working!', 
        time: new Date(),
        status: 'active'
    })
})

// Root route with CORS info
app.get('/', (req, res) => {
    res.json({
        message: 'Chat App API Server',
        version: '1.0.0',
        cors: {
            allowedOrigins: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
            credentials: true
        },
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            chat: '/api/chat',
            test: '/api/test'
        }
    })
})

// Handle 404 errors
app.use((req, res) => {
    res.status(404).json({ 
        success: false, 
        message: `Route ${req.originalUrl} not found` 
    })
})

// Global error handler
app.use((err, req, res, next) => {
    console.error('Error:', err.message)
    res.status(500).json({ 
        success: false, 
        message: err.message || 'Internal server error' 
    })
})

// Create HTTP server
const server = http.createServer(app)

// Initialize socket server
socketServer(server)

// Start server
const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
    console.log(`📡 Test API: http://localhost:${PORT}/api/test`)
    console.log(`🔌 Socket.io ready on port ${PORT}`)
    console.log(`📁 Uploads served from: /uploads`)
})

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server')
    server.close(() => {
        console.log('HTTP server closed')
        process.exit(0)
    })
})