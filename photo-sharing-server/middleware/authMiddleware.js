const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "photo_sharing_secret_key_2026";
const revokedTokens = new Set();

function signToken(user) {
  return jwt.sign(
    {
      _id: user._id.toString(),
      login_name: user.login_name,
      first_name: user.first_name,
      last_name: user.last_name,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function extractToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function revokeToken(token) {
  if (token) {
    revokedTokens.add(token);
  }
}

function extractAuthUser(req) {
  if (req.session && req.session.user && req.session.user._id) {
    return req.session.user;
  }

  const token = extractToken(req);
  if (token && !revokedTokens.has(token)) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded;
    } catch (err) {
      return null;
    }
  }

  return null;
}

function requireAuth(req, res, next) {
  const authUser = extractAuthUser(req);
  if (!authUser) {
    return res.status(401).json({
      success: false,
      msg: "Vui lòng đăng nhập để truy cập tính năng này.",
    });
  }
  req.user = authUser;
  next();
}

module.exports = {
  signToken,
  extractToken,
  revokeToken,
  extractAuthUser,
  requireAuth,
};

