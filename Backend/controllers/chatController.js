const express = require('express')
const { sendMessage, getMessages } = require('../controllers/messageController')
const authMiddleware = require('../middleware/authMiddleware')
const router = express.Router()

router.post('/sendMessage', authMiddleware, sendMessage)
router.get('/getMessage/:sender/:receiver', authMiddleware, getMessages)

module.exports = router