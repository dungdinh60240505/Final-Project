const mongoose = require("mongoose");

/**
 * Define the Mongoose Schema for a Comment.
 */
const commentBlogSchema = new mongoose.Schema({
    // The text of the comment.
    comment: String,
    // The date and time when the comment was created.
    date_time: { type: Date, default: Date.now },
    // The ID of the user who created the comment.
    user_id: mongoose.Schema.Types.ObjectId,
});

/**
 * Define the Mongoose Schema for a Photo.
 */
const blogSchema = new mongoose.Schema({
    // Name of the file containing the photo (in the project6/images directory).
    title: { type: String },
    content: { type: String },
    // The date and time when the photo was added to the database.
    date_time: { type: Date, default: Date.now },
    // The ID of the user who created the photo.
    user_id: mongoose.Schema.Types.ObjectId,
    // Array of comment objects representing the comments made on this photo.
    comments: [commentBlogSchema],
});

/**
 * Create a Mongoose Model for a Photo using the photoSchema.
 */
const Blog = mongoose.model.Blogs || mongoose.model("blogs", blogSchema);

/**
 * Make this available to our application.
 */
module.exports = Blog;
