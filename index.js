const express = require("express")
const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const multer = require("multer")
const pdfParse = require("pdf-parse")
const mammoth = require("mammoth")
const path = require("path")
const User = require("./models/User")
const Post = require("./models/Post")
const app = express()
const upload = multer()
const SECRET = "supersecretkey"

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"))
})


mongoose.connect("mongodb+srv://toshidev0:zcode22107@dbtxt.3dxoaud.mongodb.net/CWTS", { useNewUrlParser: true, useUnifiedTopology: true })

app.post("/api/signup", async (req, res) => {
  try {
    const { name, number, password } = req.body
    if (!name || !number || !password) return res.status(400).json({ error: "Missing fields" })
    const existing = await User.findOne({ number })
    if (existing) return res.status(400).json({ error: "Number already registered" })
    const hashed = await bcrypt.hash(password, 10)
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const user = new User({ name, number, password: hashed, role: "student", verified: false, confirmationCode: code, codeExpires: Date.now() + 10 * 60 * 1000 })
    await user.save()
    res.json({ success: true, message: "Confirmation code sent" })
  } catch {
    res.status(500).json({ error: "Signup failed" })
  }
})

app.post("/api/teacher/signup", async (req, res) => {
  try {
    const { name, number, password } = req.body
    if (!name || !number || !password) return res.status(400).json({ error: "Missing fields" })
    const existing = await User.findOne({ number })
    if (existing) return res.status(400).json({ error: "Number already registered" })
    const hashed = await bcrypt.hash(password, 10)
    const teacher = new User({ name, number, password: hashed, role: "teacher", verified: true })
    await teacher.save()
    res.json({ success: true, message: "Teacher account created successfully" })
  } catch {
    res.status(500).json({ error: "Teacher signup failed" })
  }
})

app.post("/api/login", async (req, res) => {
  try {
    const { number, password } = req.body
    const user = await User.findOne({ number })
    if (!user) return res.status(400).json({ error: "User not found" })
    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(400).json({ error: "Invalid password" })
    const token = jwt.sign({ id: user._id, role: user.role }, SECRET, { expiresIn: "2h" })
    res.json({ success: true, token, role: user.role })
  } catch {
    res.status(500).json({ error: "Login failed" })
  }
})

function authTeacher(req, res, next) {
  const authHeader = req.headers["authorization"]
  if (!authHeader) return res.status(401).json({ error: "No token provided" })
  const token = authHeader.split(" ")[1]
  jwt.verify(token, SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: "Invalid token" })
    if (decoded.role !== "teacher") return res.status(403).json({ error: "Access denied" })
    req.user = decoded
    next()
  })
}

app.post("/api/admin/upload", authTeacher, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" })
    const { caption, teacher } = req.body
    let textContent = ""
    if (req.file.mimetype === "application/pdf") {
      const data = await pdfParse(req.file.buffer)
      textContent = data.text
    } else if (req.file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const result = await mammoth.extractRawText({ buffer: req.file.buffer })
      textContent = result.value
    } else {
      return res.status(400).json({ error: "Only PDF or DOCX allowed" })
    }
    const post = new Post({ title: req.file.originalname, caption: caption || "", teacher: teacher || "Unknown Teacher", content: textContent, file: req.file.buffer, fileType: req.file.mimetype })
    await post.save()
    res.json({ success: true, message: "Post uploaded successfully" })
  } catch {
    res.status(500).json({ error: "Upload failed" })
  }
})

app.get("/api/posts", async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 })
  res.json(posts)
})

app.get("/api/posts/:id/download", async (req, res) => {
  const post = await Post.findById(req.params.id)
  if (!post) return res.status(404).json({ error: "Not found" })
  res.setHeader("Content-Type", post.fileType)
  res.setHeader("Content-Disposition", `attachment; filename="${post.title}"`)
  res.send(post.file)
})

app.listen(3000, () => console.log("Server running on http://localhost:3000"))
