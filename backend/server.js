const express = require("express");

const cors = require("cors");

const http = require("http");

const dotenv = require("dotenv");

const jwt = require("jsonwebtoken");

const { Server } = require("socket.io");

/* Routes */
const authRoutes = require("./routes/authRoutes");

const messageRoutes = require("./routes/messageRoutes");

dotenv.config();

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL || "https://chat-app-rho-five-70.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim());

/* Middleware */
app.use(cors({
  origin: allowedOrigins,
}));

app.use(express.json());

/* Routes */
app.use("/api/auth", authRoutes);

app.use("/api/messages", messageRoutes);

/* HTTP Server */
const server = http.createServer(app);

/* Socket.io */
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error("Authentication required"));
  }

  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    next(new Error("Authentication failed"));
  }
});

/* Online Users */
let onlineUsers = [];

/* Socket Connection */
io.on("connection", (socket) => {

  console.log("User connected");

  /* Join */
  socket.on("join", () => {

    const username = socket.user.username;

    socket.username = username;

    console.log(username);

    if (
      !onlineUsers.includes(username)
    ) {

      onlineUsers.push(username);

    }

    io.emit(
      "online_users",
      onlineUsers
    );

  });

  /* Send Message */
  socket.on(
      "send_message",
      (data) => {

      if (data.sender !== socket.user.username) {
        return;
      }

      socket.broadcast.emit(
        "receive_message",
        data
      );

    }
  );

  /* Typing */
  socket.on(
    "typing",
    (username) => {

      if (username !== socket.user.username) {
        return;
      }

      socket.broadcast.emit(
        "typing",
        username
      );

    }
  );

  /* Disconnect */
  socket.on("disconnect", () => {

    console.log(
      "User disconnected"
    );

    onlineUsers =
      onlineUsers.filter(
        (user) =>
          user !== socket.username
      );

    io.emit(
      "online_users",
      onlineUsers
    );

  });

});

/* Test Route */
app.get("/", (req, res) => {

  res.send("Backend Running");

});

/* Start Server */
const PORT =
  process.env.PORT || 5000;

server.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );

});
