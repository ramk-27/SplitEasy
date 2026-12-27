
const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    paidBy: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Food",
        "Travel",
        "Shopping",
        "Rent",
        "Entertainment",
        "Other"
      ]
    },

    date: {
      type: String,
      required: true
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },

    clientId: {
      type: Number,
      default: null
    },

    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      immutable: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    }
  },
  {
    timestamps: true
  }
);

expenseSchema.index({
  group: 1,
  createdAt: -1
});

module.exports = mongoose.model("Expense", expenseSchema);
