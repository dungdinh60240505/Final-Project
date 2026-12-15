const mongoose = require("mongoose");
const UserModel = require("../db/userModel.js");
const PhotoModel = require("../db/photoModel.js");

const UserController = {
  async getList(req, res) {
    try {
      const [users, photos] = await Promise.all([
        UserModel.find().select("-password"),
        PhotoModel.find().select("user_id comments"),
      ]);

      const photoCountMap = {};
      const commentCountMap = {};

      for (const p of photos) {
        if (p.user_id) {
          const uid = p.user_id.toString();
          photoCountMap[uid] = (photoCountMap[uid] || 0) + 1;
        }
        if (Array.isArray(p.comments)) {
          for (const c of p.comments) {
            if (c.user_id) {
              const cid = c.user_id.toString();
              commentCountMap[cid] = (commentCountMap[cid] || 0) + 1;
            }
          }
        }
      }

      const enrichedUsers = users.map((u) => {
        const plain = u.toObject();
        const idStr = plain._id.toString();
        return {
          ...plain,
          photo_count: photoCountMap[idStr] || 0,
          comment_count: commentCountMap[idStr] || 0,
        };
      });

      return res.status(200).json({
        success: true,
        msg: "Lấy danh sách user thành công",
        data: enrichedUsers,
      });
    } catch (error) {
      console.log("Lỗi khi lấy danh sách user: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi khi lấy danh sách user",
      });
    }
  },

  async getDetail(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          msg: "ID người dùng không hợp lệ",
        });
      }

      const user = await UserModel.findById(id).select("-password");
      if (!user) {
        return res.status(404).json({
          success: false,
          msg: "Không tìm thấy người dùng",
        });
      }

      return res.status(200).json({
        success: true,
        msg: "Lấy thông tin user thành công",
        ...user.toObject(),
        data: user,
      });
    } catch (error) {
      console.log("Lỗi khi lấy chi tiết user: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi khi lấy chi tiết user",
      });
    }
  },

  async add(req, res) {
    try {
      const {
        login_name,
        password,
        first_name,
        last_name,
        location = "",
        description = "",
        occupation = "",
      } = req.body || {};

      if (!login_name || typeof login_name !== "string" || !login_name.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập tên đăng nhập (login_name).",
        });
      }

      if (!password || typeof password !== "string" || !password.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập mật khẩu (password).",
        });
      }

      if (!first_name || typeof first_name !== "string" || !first_name.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập tên (first_name).",
        });
      }

      if (!last_name || typeof last_name !== "string" || !last_name.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập họ (last_name).",
        });
      }

      const normalizedLogin = login_name.trim();
      const existingUser = await UserModel.findOne({ login_name: normalizedLogin });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          msg: `Tên đăng nhập "${normalizedLogin}" đã tồn tại, vui lòng chọn tên khác.`,
        });
      }

      const newUser = await UserModel.create({
        login_name: normalizedLogin,
        password,
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        location: typeof location === "string" ? location.trim() : "",
        description: typeof description === "string" ? description.trim() : "",
        occupation: typeof occupation === "string" ? occupation.trim() : "",
      });

      const safeUser = newUser.toObject();
      delete safeUser.password;

      return res.status(200).json({
        success: true,
        msg: "Đăng ký tài khoản thành công!",
        _id: safeUser._id,
        login_name: safeUser.login_name,
        first_name: safeUser.first_name,
        last_name: safeUser.last_name,
        data: safeUser,
      });
    } catch (error) {
      console.log("Lỗi khi đăng ký user: ", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi đăng ký tài khoản",
      });
    }
  },
};

module.exports = UserController;
