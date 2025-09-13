const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
  name: String,
  number: String,
  password: String,
  role: { type: String, enum: ["student", "teacher"], default: "student" },
  verified: Boolean,
  confirmationCode: String,
  codeExpires: Date
})

module.exports = mongoose.model("User", userSchema)
