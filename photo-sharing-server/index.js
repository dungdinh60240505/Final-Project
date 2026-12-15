const express = require("express");
const app = express();
const cors = require("cors");
const session = require("express-session");
const path = require("path");
require("dotenv").config();

const dbConnect = require("./db/dbConnect");
const AdminRouter = require("./routes/AdminRouter");
const UserRouter = require("./routes/UserRouter");
const PhotoRouter = require("./routes/PhotoRouter");
const CommentRouter = require("./routes/CommentRouter");
const BlogRouter = require("./routes/BlogRouter");
const { requireAuth } = require("./middleware/authMiddleware");

dbConnect();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "photo_sharing_session_secret_2026",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

app.use("/images", express.static(path.join(__dirname, "images")));

// Auth & Admin endpoints (supports both /admin/* and /api/admin/*)
app.use("/admin", AdminRouter);
app.use("/api/admin", AdminRouter);

// User endpoints (supports both /user and /api/user)
app.use("/user", UserRouter);
app.use("/api/user", UserRouter);

// Photo endpoints (supports /photos/new, /photosOfUser/:id, and /api/photo/*)
app.use("/photos", PhotoRouter);
app.use("/photosOfUser", PhotoRouter);
app.use("/api/photo", PhotoRouter);

// Comment endpoints (supports /commentsOfPhoto/:photo_id and /api/comment/*)
app.use("/commentsOfPhoto", CommentRouter);
app.use("/api/comment", CommentRouter);

// Blog endpoints (protected by requireAuth)
app.use("/api/blog", requireAuth, BlogRouter);

app.get("/", (_request, response) => {
  response.send({ message: "Hello from photo-sharing app API!" });
});

app.listen(8081, () => {
  console.log("server listening on port 8081");
});
