const BlogModel = require("../db/blogModel.js");

const BlogController = {
    // GET: Lấy danh sách Blog
    async getList(req, res) {
        try {

            const blogs = await BlogModel.find().sort({ date_time: -1 });

            return res.status(200).json({
                success: true,
                msg: "Lấy danh sách blog thành công.",
                data: blogs,
            });
        } catch (error) {
            console.log("Lỗi khi lấy danh sách blog: ", error);
            return res.status(500).json({
                success: false,
                msg: "Lỗi server khi lấy danh sách blog",
            });
        }
    },

    // POST: Thêm mới Blog
    async add(req, res) {
        try {
            const data = req.body;

            if (!data.title || !data.content) {
                return res.status(400).json({
                    success: false,
                    msg: "Vui lòng nhập đầy đủ tiêu đề (title) và nội dung (content).",
                });
            }

            const newBlog = await BlogModel.create({
                ...data
            });

            return res.status(201).json({
                success: true,
                msg: "Thêm blog thành công.",
                data: newBlog,
            });
        } catch (error) {
            console.log("Lỗi khi thêm blog: ", error);
            return res.status(500).json({
                success: false,
                msg: "Lỗi server khi thêm blog",
            });
        }
    },

    // POST: Sửa Blog (hỗ trợ truyền id qua params /:id hoặc trong body._id / body.id)
    async update(req, res) {
        try {
            const blogId = req.params.id;
            const { title, content } = req.body;

            if (!blogId) {
                return res.status(400).json({
                    success: false,
                    msg: "Thiếu ID blog cần cập nhật.",
                });
            }

            const updateData = {};
            if (title !== undefined) updateData.title = title;
            if (content !== undefined) updateData.content = content;

            const updatedBlog = await BlogModel.findByIdAndUpdate(
                blogId,
                updateData,
                { new: true }
            );

            if (!updatedBlog) {
                return res.status(404).json({
                    success: false,
                    msg: "Không tìm thấy blog để cập nhật.",
                });
            }

            return res.status(200).json({
                success: true,
                msg: "Cập nhật blog thành công.",
                data: updatedBlog,
            });
        } catch (error) {
            console.log("Lỗi khi cập nhật blog: ", error);
            return res.status(500).json({
                success: false,
                msg: "Lỗi server khi cập nhật blog",
            });
        }
    },


    async delete(req, res) {
        const id = req.params.id;
        console.log("controller delete");
        try {
            const deleted = await BlogModel.deleteOne({ _id: id });
            return res.status(200).json({
                success: true,
                msg: "Xóa blog thành công.",
                deleted: deleted
            });
        } catch (error) {
            console.log("Lỗi khi xoá blog: ", error);
            return res.status(500).json({
                success: false,
                msg: "Lỗi server khi xoá blog",
            });
        }

    }
};

module.exports = BlogController;

