const mongoose = require("mongoose");
const PhotoModel = require("../db/photoModel.js");
const UserModel = require("../db/userModel.js");
const { enrichPhotos } = require("./PhotoController.js");

const CommentController = {
  async addPhotoComment(req, res) {
    try {
      const photoId = req.params.photo_id || req.params.id;
      const { comment } = req.body || {};

      if (!comment || typeof comment !== "string" || !comment.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Nội dung bình luận không được để trống.",
        });
      }

      if (!mongoose.Types.ObjectId.isValid(photoId)) {
        return res.status(400).json({
          success: false,
          msg: "ID ảnh không hợp lệ.",
        });
      }

      const photo = await PhotoModel.findById(photoId);
      if (!photo) {
        return res.status(400).json({
          success: false,
          msg: "Không tìm thấy ảnh để bình luận.",
        });
      }

      const newComment = {
        comment: comment.trim(),
        date_time: new Date(),
        user_id: req.user._id,
      };

      photo.comments.push(newComment);
      await photo.save();

      const [enrichedPhoto] = await enrichPhotos([photo]);
      const savedComment =
        enrichedPhoto.comments[enrichedPhoto.comments.length - 1];

      const author = await UserModel.findById(req.user._id).select(
        "_id first_name last_name login_name"
      );

      return res.status(200).json({
        success: true,
        msg: "Thêm bình luận thành công!",
        data: {
          ...savedComment,
          user: author ? author.toObject() : savedComment.user,
        },
        photo: enrichedPhoto,
      });
    } catch (error) {
      console.error("Lỗi khi thêm bình luận:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi thêm bình luận.",
      });
    }
  },
};

module.exports = CommentController;

