const mongoose = require('mongoose')

const connectDB = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/chat-app')
        console.log('Database connected !!')
    } catch (error) {
        console.log('Error while connecting database:', error)
    }
}

module.exports = connectDB