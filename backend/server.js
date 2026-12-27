
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

require("dotenv").config();

// Import routes
const expenseRoutes = require("./routes/expenseRoutes");
const authRoutes = require("./routes/authRoutes");
const groupRoutes = require("./routes/groupRoutes");
const invitationRoutes = require("./routes/invitationRoutes");
const inviteLinkRoutes = require("./routes/inviteLinkRoutes");
const participantRoutes = require("./routes/participantRoutes");

// Import models
const User = require("./models/User");
const Group = require("./models/Group");
const Invitation = require("./models/Invitation");
const InviteLink = require("./models/InviteLink");
const Participant = require("./models/Participant");

const app = express();

// Validate JWT secret
if (
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 64
) {
  console.error("JWT_SECRET is missing or too short");
  process.exit(1);
}

// Middleware
const origin = process.env.CLIENT_URL || "http://localhost:5173";
if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) throw new Error("Set CLIENT_URL");
app.use(cors({origin: origin.replace(/\/$/, "")}));
app.get("/api/health", (req,res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({status:ready ? "ok" : "unavailable"});
});
app.use(express.json());

// Backend health check
app.get("/", (req, res) => {
  res.send("SplitEasy Backend is Running Successfully!");
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/invite-links", inviteLinkRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/participants", participantRoutes);

app.use((err,req,res,next) => {
  if (res.headersSent) return next(err);
  res.status(err.status === 400 ? 400 : 500).json({message:"Request failed. Check the data and retry."});
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected Successfully!");

    // Initialize database indexes
    await User.init();
    await Group.init();
    await Invitation.init();
    await InviteLink.init();
    await Participant.init();

    console.log("Participant model initialized successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`SplitEasy server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Backend Startup Failed:", error.message);
    process.exit(1);
  });
