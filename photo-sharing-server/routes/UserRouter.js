const express = require("express");
const router = express.Router();
const UserController = require("../controllers/UserController.js");
const AdminController = require("../controllers/AdminController.js");
const { requireAuth } = require("../middleware/authMiddleware.js");

router.get("/", requireAuth, UserController.getList);
router.post("/change-password", requireAuth, AdminController.changePassword);
router.put("/change-password", requireAuth, AdminController.changePassword);
router.get("/:id", requireAuth, UserController.getDetail);
router.post("/", UserController.add);

module.exports = router;
