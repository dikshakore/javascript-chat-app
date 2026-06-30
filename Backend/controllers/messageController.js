const Message = require('../models/Message')

exports.sendMessage = async (req, res) => {
    try {
        const { sender, receiver, message } = req.body
        const msg = await Message.create({ sender, receiver, message })
        res.json(msg)
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

exports.getMessages = async (req, res) => {
    try {
        const { sender, receiver } = req.params
        const messages = await Message.find({
            $or: [
                { sender, receiver },
                { sender: receiver, receiver: sender }
            ]
        }).sort({ createdAt: 1 })
        res.json(messages)
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}