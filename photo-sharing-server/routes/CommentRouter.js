const express = require("express");
const router = express.Router();
const CommentController = require("../controllers/CommentController.js");
const { requireAuth } = require("../middleware/authMiddleware.js");

router.post(
  "/commentsOfPhoto/:photo_id",
  requireAuth,
  CommentController.addPhotoComment
);
router.post("/:photo_id", requireAuth, CommentController.addPhotoComment);

module.exports = router;

