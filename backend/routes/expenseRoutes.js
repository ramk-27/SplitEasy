
const express = require("express");
const mongoose = require("mongoose");

const Expense = require("../models/Expense");
const Group = require("../models/Group");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Require authentication for all expense routes
router.use(authMiddleware);

// Verify group membership
const verifyGroupMembership = async (req, res, next) => {
  try {
    const groupId = req.query.groupId;

    if (
      typeof groupId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(groupId)
    ) {
      return res.status(400).json({
        message: "A valid group ID is required"
      });
    }

    const group = await Group.findOne({
      _id: groupId,
      "members.user": req.userId
    }).populate("members.user","name");

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied"
      });
    }

    req.groupId = group._id;
    req.group = group;

    next();

  } catch (error) {
    return res.status(500).json({
      message: "Failed to verify group membership"
    });
  }
};

// Require group membership for all expense operations
router.use(verifyGroupMembership);

// Extract only permitted expense fields
const allowedFields = [
  "description",
  "amount",
  "paidBy",
  "category",
  "date",
  "notes",
  "clientId"
];

function getExpenseData(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return null;
  }

  const data = {};

  for (const field of allowedFields) {
    if (
      Object.prototype.hasOwnProperty.call(body, field)
    ) {
      data[field] = body[field];
    }
  }

  if ("amount" in data && (typeof data.amount !== "number" || !Number.isFinite(data.amount) ||
      data.amount < 0.01 || data.amount > 1e9 || Number(data.amount.toFixed(2)) !== data.amount)) return null;
  if ("paidBy" in data && (typeof data.paidBy !== "string" || !data.paidBy.trim())) return null;
  return data;
}

// Handle validation errors safely
function handleExpenseError(res, error, message) {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: "Invalid expense data"
    });
  }

  return res.status(500).json({
    message
  });
}

const groupLedger = require("../utils/groupLedger");
async function validPayer(req, data) {
  if (!("paidBy" in data)) return true;
  const ledger = await groupLedger(req.group);
  return ledger.people.some(p => p.name === data.paidBy.trim());
}

// GET: Fetch expenses belonging to the selected group
router.get("/", async (req, res) => {
  try {
    const expenses = await Expense.find({
      group: req.groupId
    }).sort({
      createdAt: -1
    });

    return res.status(200).json(expenses);

  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch expenses"
    });
  }
});

// POST: Add a new expense to the selected group
router.post("/", async (req, res) => {
  try {
    const expenseData = getExpenseData(req.body);

    if (!expenseData) {
      return res.status(400).json({
        message: "Invalid expense data"
      });
    }

    if (!await validPayer(req, expenseData)) {
      return res.status(400).json({message:"Choose a payer from this group."});
    }
    const expense = await Expense.create({
      ...expenseData,
      group: req.groupId,
      createdBy: req.userId
    });

    return res.status(201).json({
      message: "Expense added successfully",
      expense
    });

  } catch (error) {
    return handleExpenseError(
      res,
      error,
      "Failed to add expense"
    );
  }
});

// PUT: Update any expense within the selected group
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid expense ID"
      });
    }

    const expenseData = getExpenseData(req.body);

    if (
      !expenseData ||
      Object.keys(expenseData).length === 0
    ) {
      return res.status(400).json({
        message: "No valid expense fields provided"
      });
    }

    if (!await validPayer(req, expenseData)) {
      return res.status(400).json({message:"Choose a payer from this group."});
    }
    const expense = await Expense.findOneAndUpdate(
      {
        _id: req.params.id,
        group: req.groupId
      },
      {
        $set: expenseData
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found"
      });
    }

    return res.status(200).json({
      message: "Expense updated successfully",
      expense
    });

  } catch (error) {
    return handleExpenseError(
      res,
      error,
      "Failed to update expense"
    );
  }
});

// DELETE: Delete any expense within the selected group
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid expense ID"
      });
    }

    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      group: req.groupId
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found"
      });
    }

    return res.status(200).json({
      message: "Expense deleted successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete expense"
    });
  }
});

module.exports = router;
