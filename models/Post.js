const mongoose = require("mongoose")

const postSchema = new mongoose.Schema({
  title: String,
  caption: String,
  content: String,
  teacher: String,
  file: Buffer,
  fileType: String,
  createdAt: { type: Date, default: Date.now }
})

module.exports = mongoose.model("Post", postSchema)
