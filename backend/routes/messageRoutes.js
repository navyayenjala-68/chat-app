const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  saveMessage,
  getMessages,
} = require("../controllers/messageController");

/* Save Message */
router.post("/", protect, saveMessage);

/* Get Messages */
router.get("/", protect, getMessages);

module.exports = router;
