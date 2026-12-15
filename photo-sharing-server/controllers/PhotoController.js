const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const PhotoModel = require("../db/photoModel.js");
const UserModel = require("../db/userModel.js");

const imagesDir = path.join(__dirname, "..", "images");
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, imagesDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const uniqueName = `U${Date.now()}_${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const uploadMiddleware = multer({ storage }).any();

async function enrichPhotos(photoDocs) {
  const plainPhotos = photoDocs.map((p) => (p.toObject ? p.toObject() : { ...p }));
  const userIds = new Set();

  for (const p of plainPhotos) {
    if (p.user_id) userIds.add(p.user_id.toString());
    if (Array.isArray(p.comments)) {
      for (const c of p.comments) {
        if (c.user_id) userIds.add(c.user_id.toString());
      }
    }
  }

  const users = await UserModel.find({
    _id: { $in: Array.from(userIds) },
  }).select("_id first_name last_name login_name");

  const userMap = {};
  for (const u of users) {
    userMap[u._id.toString()] = u.toObject();
  }

  return plainPhotos.map((p) => ({
    ...p,
    user: p.user_id ? userMap[p.user_id.toString()] || null : null,
    comments: (p.comments || []).map((c) => ({
      ...c,
      user: c.user_id ? userMap[c.user_id.toString()] || null : null,
    })),
  }));
}

const PhotoController = {
  uploadMiddleware,
  enrichPhotos,

  async getList(req, res) {
    try {
      const photos = await PhotoModel.find().sort({ date_time: -1 });
      const enriched = await enrichPhotos(photos);
      return res.status(200).json({
        success: true,
        msg: "List photo thành công.",
        data: enriched,
      });
    } catch (error) {
      console.log("Lỗi khi list photo: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi lấy danh sách photo",
      });
    }
  },

  async getDetail(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          msg: "ID không hợp lệ",
          data: [],
        });
      }

      let photos = await PhotoModel.find({ user_id: id }).sort({ date_time: -1 });
      if (photos.length === 0) {
        const singlePhoto = await PhotoModel.findById(id);
        if (singlePhoto) {
          photos = [singlePhoto];
        }
      }

      const enriched = await enrichPhotos(photos);
      return res.status(200).json({
        success: true,
        data: enriched,
        msg: "Lấy danh sách photo thành công",
      });
    } catch (error) {
      console.log("Lỗi khi lấy chi tiết photo: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi lấy chi tiết photo",
      });
    }
  },

  async add(req, res) {
    try {
      const uploadedFile = req.file || (Array.isArray(req.files) && req.files[0]);

      if (!uploadedFile || uploadedFile.size === 0) {
        if (uploadedFile && uploadedFile.path && fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }
        return res.status(400).json({
          success: false,
          msg: "Vui lòng chọn một file ảnh hợp lệ để tải lên.",
        });
      }

      if (uploadedFile.mimetype && !uploadedFile.mimetype.startsWith("image/")) {
        if (uploadedFile.path && fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }
        return res.status(400).json({
          success: false,
          msg: "Chỉ chấp nhận file định dạng hình ảnh.",
        });
      }

      const newPhoto = await PhotoModel.create({
        file_name: uploadedFile.filename,
        date_time: new Date(),
        user_id: req.user._id,
        comments: [],
      });

      const [enrichedPhoto] = await enrichPhotos([newPhoto]);

      return res.status(200).json({
        success: true,
        msg: "Tải ảnh lên thành công!",
        ...enrichedPhoto,
        data: enrichedPhoto,
      });
    } catch (error) {
      console.log("Lỗi khi upload photo:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi tải ảnh lên",
      });
    }
  },

  async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted = await PhotoModel.findByIdAndDelete(id);
      return res.status(200).json({
        success: true,
        msg: "Xoá photo thành công",
        data: deleted,
      });
    } catch (error) {
      console.log("Lỗi khi xoá photo: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi xoá photo",
      });
    }
  },
};

module.exports = PhotoController;
