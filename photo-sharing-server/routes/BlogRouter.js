const express = require("express");
const Photo = require("../db/blogModel");
const router = express.Router();
const BlogController = require('../controllers/BlogController.js');

router.post("/", BlogController.add);

router.get("/", BlogController.getList);
router.post("/:id", BlogController.update);
router.delete(`/:id`, BlogController.delete);
module.exports = router;
