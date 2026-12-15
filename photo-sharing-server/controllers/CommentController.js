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

  async getCommentsOfUser(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          msg: "ID người dùng không hợp lệ.",
          data: [],
        });
      }

      const photos = await PhotoModel.find({ "comments.user_id": id }).sort({
        date_time: -1,
      });
      const enrichedPhotos = await enrichPhotos(photos);

      const userComments = [];
      for (const photo of enrichedPhotos) {
        for (const cmt of photo.comments || []) {
          if (cmt.user_id && cmt.user_id.toString() === id.toString()) {
            userComments.push({
              _id: cmt._id,
              comment: cmt.comment,
              date_time: cmt.date_time,
              user_id: cmt.user_id,
              user: cmt.user || null,
              photo_id: photo._id,
              file_name: photo.file_name,
              photo_user_id: photo.user_id,
              photo_owner: photo.user || null,
              photo_date_time: photo.date_time,
            });
          }
        }
      }

      userComments.sort(
        (a, b) => new Date(b.date_time || 0) - new Date(a.date_time || 0)
      );

      return res.status(200).json({
        success: true,
        msg: "Lấy danh sách bình luận của user thành công.",
        data: userComments,
      });
    } catch (error) {
      console.error("Lỗi khi lấy bình luận của user:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi lấy danh sách bình luận của người dùng.",
      });
    }
  },
};

module.exports = CommentController;

