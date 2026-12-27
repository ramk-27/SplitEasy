const express = require("express");
const mongoose = require("mongoose");
const Group = require("../models/Group");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all group routes
router.use(authMiddleware);

// CREATE GROUP
router.post("/", async (req, res) => {
  try {
    const { name, description = "" } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "A valid group name is required"
      });
    }

    if (
      typeof description !== "string" ||
      description.trim().length > 300
    ) {
      return res.status(400).json({
        message: "Invalid group description"
      });
    }

    const group = await Group.create({
      name: name.trim(),
      description: description.trim(),
      createdBy: req.userId,
      members: [
        {
          user: req.userId,
          role: "admin"
        }
      ]
    });

    res.status(201).json({
      message: "Group created successfully",
      group
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to create group"
    });
  }
});

// GET ALL GROUPS OF LOGGED-IN USER
router.get("/", async (req, res) => {
  try {
    const groups = await Group.find({
      "members.user": req.userId
    })
      .populate("members.user", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(groups);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve groups"
    });
  }
});

// GET SINGLE GROUP DETAILS
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    const group = await Group.findOne({
      _id: req.params.id,
      "members.user": req.userId
    }).populate("members.user", "name");

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    res.status(200).json(group);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve group"
    });
  }
});

const groupLedger = require("../utils/groupLedger");
router.get("/:id/settlements", async (req,res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(400).json({message:"Invalid group ID"});
  const group = await Group.findOne({_id:req.params.id, "members.user":req.userId}).populate("members.user","name");
  if (!group) return res.status(404).json({message:"Group not found"});
  const ledger = await groupLedger(group);
  ledger.isAdmin = group.members.some(m => m.user?._id.equals(req.userId) && m.role === "admin");
  res.set("Cache-Control","no-store").json(ledger);
});
module.exports = router;