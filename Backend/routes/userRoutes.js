const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");

const upload = require("../middleware/upload");
const { getAllUsers , getMe , getUserById , updateMe , changePassword  } = require("../controllers/usersController");

router.get("/me", protect, getMe);
router.put("/me", protect, upload.single("image"), updateMe);
router.put("/change-password", protect, changePassword);
router.get("/:id", protect, getUserById);                   
router.get("/", getAllUsers);




module.exports = router;