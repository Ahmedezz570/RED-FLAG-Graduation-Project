const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");

const upload = require("../middleware/upload");
const { getAllUsers , getMe , getUserById , updateMe } = require("../controllers/usersController");

router.get("/me", protect, getMe);
router.put("/me", protect, upload.single("image"), updateMe);
router.get("/:id", protect, getUserById);                   
router.get("/", getAllUsers);




module.exports = router;