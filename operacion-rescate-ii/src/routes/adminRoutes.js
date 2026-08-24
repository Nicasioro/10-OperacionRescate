const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { listUsers } = require("../controllers/adminController");

const router = express.Router();

router.get("/all", authMiddleware, listUsers);

module.exports = router;
