const express = require("express");
const router = express.Router();
const AdminController = require("../controllers/AdminController.js");
const { requireAuth } = require("../middleware/authMiddleware.js");

router.post("/login", AdminController.login);
router.post("/logout", AdminController.logout);
router.post("/change-password", requireAuth, AdminController.changePassword);
router.get("/me", requireAuth, AdminController.me);

module.exports = router;

