const express = require("express");

const router = express.Router();

const {
  checkMessage,
  checkUrl,
  getUserHistory,
} = require("../controllers/historyController");

const {protect} = require("../middleware/auth");

console.log({
  protect: typeof protect,
  checkMessage: typeof checkMessage,
  checkUrl: typeof checkUrl,
  getUserHistory: typeof getUserHistory,
});
router.post("/message", protect, checkMessage);

router.post("/url", protect, checkUrl);

router.get("/", protect, getUserHistory);

module.exports = router;