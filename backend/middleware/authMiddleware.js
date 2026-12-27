const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (
    !authHeader ||
    !/^Bearer\s+\S+$/i.test(authHeader)
  ) {
    return res.status(401).json({
      message: "Access denied. No valid token provided."
    });
  }

  const token = authHeader.split(/\s+/)[1];

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"]
      }
    );

    if (
      !decoded.userId ||
      !mongoose.isValidObjectId(decoded.userId)
    ) {
      return res.status(401).json({
        message: "Invalid token."
      });
    }

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token."
    });
  }

  try {
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        message: "User not found."
      });
    }

    req.user = user;
    req.userId = user._id;

    next();

  } catch (error) {
    return res.status(500).json({
      message: "Authentication service unavailable."
    });
  }
};

module.exports = authMiddleware;