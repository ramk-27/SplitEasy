
const mongoose = require("mongoose");

const settlementSchema = new mongoose.Schema(
  {
    from: {
      type: String,
      required: true,
      trim: true
    },

    to: {
      type: String,
      required: true,
      trim: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    status: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending"
    },

    clientId: {
      type: String,
      required: true,
      unique: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Settlement", settlementSchema);
