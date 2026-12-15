const UserModel = require("../db/userModel.js");
const {
  signToken,
  extractToken,
  revokeToken,
  extractAuthUser,
} = require("../middleware/authMiddleware.js");

function sanitizeUser(userDoc) {
  if (!userDoc) return null;
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
}

const AdminController = {
  async login(req, res) {
    try {
      const { login_name, password } = req.body || {};

      if (!login_name || typeof login_name !== "string" || !login_name.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập tên đăng nhập (login_name).",
        });
      }

      if (!password || typeof password !== "string") {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập mật khẩu.",
        });
      }

      const user = await UserModel.findOne({ login_name: login_name.trim() });
      if (!user) {
        return res.status(400).json({
          success: false,
          msg: "Tên đăng nhập không tồn tại.",
        });
      }

      if (user.password !== password) {
        return res.status(400).json({
          success: false,
          msg: "Mật khẩu không chính xác.",
        });
      }

      const safeUser = sanitizeUser(user);
      if (req.session) {
        req.session.user = {
          _id: safeUser._id.toString(),
          login_name: safeUser.login_name,
          first_name: safeUser.first_name,
          last_name: safeUser.last_name,
        };
      }

      const token = signToken(safeUser);

      return res.status(200).json({
        success: true,
        msg: "Đăng nhập thành công!",
        _id: safeUser._id,
        login_name: safeUser.login_name,
        first_name: safeUser.first_name,
        last_name: safeUser.last_name,
        location: safeUser.location,
        description: safeUser.description,
        occupation: safeUser.occupation,
        token,
        data: safeUser,
      });
    } catch (error) {
      console.error("Lỗi khi đăng nhập:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi đăng nhập.",
      });
    }
  },

  async logout(req, res) {
    try {
      const currentUser = extractAuthUser(req);
      if (!currentUser) {
        return res.status(400).json({
          success: false,
          msg: "Người dùng hiện chưa đăng nhập.",
        });
      }

      const token = extractToken(req);
      if (token) {
        revokeToken(token);
      }

      if (req.session) {
        req.session.destroy((err) => {
          if (err) {
            console.error("Lỗi huỷ session:", err);
          }
        });
      }

      return res.status(200).json({
        success: true,
        msg: "Đăng xuất thành công!",
      });
    } catch (error) {
      console.error("Lỗi khi đăng xuất:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi đăng xuất.",
      });
    }
  },

  async changePassword(req, res) {
    try {
      const oldPassword = req.body.old_password ?? req.body.oldPassword ?? req.body.currentPassword;
      const newPassword = req.body.new_password ?? req.body.newPassword;
      const confirmPassword = req.body.confirm_password ?? req.body.confirmPassword;

      if (!oldPassword || typeof oldPassword !== "string") {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập mật khẩu hiện tại.",
        });
      }

      if (!newPassword || typeof newPassword !== "string" || !newPassword.trim()) {
        return res.status(400).json({
          success: false,
          msg: "Vui lòng nhập mật khẩu mới.",
        });
      }

      if (confirmPassword !== undefined && newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          msg: "Mật khẩu mới và xác nhận mật khẩu không khớp.",
        });
      }

      if (oldPassword === newPassword) {
        return res.status(400).json({
          success: false,
          msg: "Mật khẩu mới phải khác mật khẩu hiện tại.",
        });
      }

      const user = await UserModel.findById(req.user._id);
      if (!user) {
        return res.status(404).json({
          success: false,
          msg: "Không tìm thấy tài khoản người dùng.",
        });
      }

      if (user.password !== oldPassword) {
        return res.status(400).json({
          success: false,
          msg: "Mật khẩu hiện tại không chính xác.",
        });
      }

      user.password = newPassword;
      await user.save();

      return res.status(200).json({
        success: true,
        msg: "Đổi mật khẩu thành công!",
      });
    } catch (error) {
      console.error("Lỗi khi đổi mật khẩu:", error);
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi đổi mật khẩu.",
      });
    }
  },

  async me(req, res) {
    try {
      const user = await UserModel.findById(req.user._id).select("-password");
      if (!user) {
        return res.status(401).json({
          success: false,
          msg: "Không tìm thấy người dùng.",
        });
      }
      return res.status(200).json({
        success: true,
        ...user.toObject(),
        data: user,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        msg: "Lỗi server khi kiểm tra phiên đăng nhập.",
      });
    }
  },
};

module.exports = AdminController;

