const express = require("express");
const router = express.Router();
const PhotoController = require("../controllers/PhotoController.js");
const CommentController = require("../controllers/CommentController.js");
const { requireAuth } = require("../middleware/authMiddleware.js");

router.post(
  "/new",
  requireAuth,
  PhotoController.uploadMiddleware,
  PhotoController.add
);
router.post(
  "/",
  requireAuth,
  PhotoController.uploadMiddleware,
  PhotoController.add
);

router.post("/:photo_id/comment", requireAuth, CommentController.addPhotoComment);
router.get("/", requireAuth, PhotoController.getList);
router.get("/:id", requireAuth, PhotoController.getDetail);
router.delete("/:id", requireAuth, PhotoController.delete);

module.exports = router;
