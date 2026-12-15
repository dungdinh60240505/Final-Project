const mongoose = require("mongoose");
require("dotenv").config();
const User = require("./userModel.js");

const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function ensureLegacyUsersHaveCredentials() {
  try {
    const users = await User.find();
    const usedLogins = new Set(
      users
        .map((u) => (u.login_name ? u.login_name.toLowerCase() : null))
        .filter(Boolean)
    );

    for (const u of users) {
      let changed = false;
      if (!u.login_name || !u.login_name.trim()) {
        const base = (u.last_name || u.first_name || "user")
          .toString()
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "");
        let candidate = base || "user";
        let suffix = 1;
        while (usedLogins.has(candidate)) {
          candidate = `${base}${suffix++}`;
        }
        u.login_name = candidate;
        usedLogins.add(candidate);
        changed = true;
      }
      if (!u.password) {
        u.password = "123456";
        changed = true;
      }
      if (changed) {
        await u.save();
        console.log(`Updated legacy user credentials: ${u.login_name}`);
      }
    }
  } catch (err) {
    console.error("Không thể cập nhật thông tin đăng nhập mặc định cho user cũ:", err);
  }
}

async function dbConnect() {
  mongoose
    .connect(process.env.DB_URL)
    .then(async () => {
      console.log("Successfully connected to MongoDB Atlas!");
      await ensureLegacyUsersHaveCredentials();
    })
    .catch((error) => {
      console.log("Unable to connect to MongoDB Atlas!");
      console.error(error);
    });
}

module.exports = dbConnect;
