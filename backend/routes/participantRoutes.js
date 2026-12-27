
const express = require("express");
const mongoose = require("mongoose");

const Participant = require("../models/Participant");
const Group = require("../models/Group");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Require authentication for all participant routes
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
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied"
      });
    }

    const membership = group.members.find(
      (member) => member.user.equals(req.userId)
    );

    req.groupId = group._id;
    req.groupRole = membership.role;

    next();
  } catch (error) {
    return res.status(500).json({
      message: "Failed to verify group membership"
    });
  }
};

router.use(verifyGroupMembership);

// Admin-only middleware
const requireGroupAdmin = (req, res, next) => {
  if (req.groupRole !== "admin") {
    return res.status(403).json({
      message: "Group admin permission required"
    });
  }

  next();
};

// GET all participants belonging to the selected group
router.get("/", async (req, res) => {
  try {
    const participants = await Participant.find({
      group: req.groupId
    })
      .populate("user", "name")
      .sort({
        isActive: -1,
        name: 1
      });

    return res.status(200).json(participants);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch participants"
    });
  }
});


// POST - Add a manual participant
router.post("/", requireGroupAdmin, async (req, res) => {
  try {
    const { name } = req.body || {};

    // Validate participant name
    if (
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "A valid participant name is required"
      });
    }

    const participantName = name.trim();

    const group = await Group.findById(req.groupId).populate("members.user", "name");
    if (group.members.some(m => m.user?.name.toLowerCase() === participantName.toLowerCase())) {
      return res.status(409).json({message:"This name belongs to a registered member"});
    }
    // Check for duplicate participant names
    const existingParticipant = await Participant.findOne({
      group: req.groupId,
      name: participantName
    }).collation({
      locale: "en",
      strength: 2
    });

    if (existingParticipant) {
      return res.status(409).json({
        message: existingParticipant.isActive
          ? "A participant with this name already exists"
          : "A participant with this name is archived"
      });
    }

    // Create a manual participant
    const participant = await Participant.create({
      group: req.groupId,
      name: participantName,
      user: null,
      type: "manual",
      createdBy: req.userId,
      isActive: true,
      archivedAt: null
    });

    return res.status(201).json({
      message: "Participant added successfully",
      participant
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Participant already exists"
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid participant data"
      });
    }

    return res.status(500).json({
      message: "Failed to add participant"
    });
  }
});

// PUT - Rename a manual participant
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body || {};

    // Validate participant ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid participant ID"
      });
    }

    // Validate participant name
    if (
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "A valid participant name is required"
      });
    }

    const participant = await Participant.findOne({
      _id: id,
      group: req.groupId
    });

    if (!participant) {
      return res.status(404).json({
        message: "Participant not found"
      });
    }

    // Registered participants cannot be renamed here
    if (participant.type !== "manual") {
      return res.status(403).json({
        message: "Registered participants cannot be renamed"
      });
    }

    // Archived participants must be restored first
    if (!participant.isActive) {
      return res.status(409).json({
        message: "Restore the participant before renaming"
      });
    }

    // Prevent historical expense references from breaking
    if (participant.name !== name.trim()) {
      return res.status(409).json({
        message: "Renaming is unavailable until participant references are migrated"
      });
    }

    return res.status(200).json({
      message: "Participant name is unchanged",
      participant
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A participant with this name already exists"
      });
    }

    return res.status(500).json({
      message: "Failed to rename participant"
    });
  }
});


// PATCH - Archive a manual participant
router.patch("/:id/archive", requireGroupAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate participant ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid participant ID"
      });
    }

    // Find participant within the selected group
    const participant = await Participant.findOne({
      _id: id,
      group: req.groupId
    });

    if (!participant) {
      return res.status(404).json({
        message: "Participant not found"
      });
    }

    // Prevent archiving registered participants
    if (participant.type !== "manual") {
      return res.status(403).json({
        message: "Registered participants cannot be archived here"
      });
    }

    // Prevent repeated archiving
    if (!participant.isActive) {
      return res.status(409).json({
        message: "Participant is already archived"
      });
    }

    // Archive without permanently deleting the participant
    const archivedParticipant = await Participant.findOneAndUpdate(
      {
        _id: id,
        group: req.groupId,
        type: "manual",
        isActive: true
      },
      {
        $set: {
          isActive: false,
          archivedAt: new Date()
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!archivedParticipant) {
      return res.status(409).json({
        message: "Participant is no longer available for archiving"
      });
    }

    return res.status(200).json({
      message: "Participant archived successfully",
      participant: archivedParticipant
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to archive participant"
    });
  }
});


// PATCH - Restore an archived manual participant
router.patch("/:id/restore", requireGroupAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate participant ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid participant ID"
      });
    }

    // Find participant within the selected group
    const participant = await Participant.findOne({
      _id: id,
      group: req.groupId
    });

    if (!participant) {
      return res.status(404).json({
        message: "Participant not found"
      });
    }

    // Only manual participants can be restored here
    if (participant.type !== "manual") {
      return res.status(403).json({
        message: "Registered participants cannot be restored here"
      });
    }

    // Prevent restoring an active participant
    if (participant.isActive) {
      return res.status(409).json({
        message: "Participant is already active"
      });
    }

    // Restore the existing participant
    const restoredParticipant = await Participant.findOneAndUpdate(
      {
        _id: id,
        group: req.groupId,
        type: "manual",
        isActive: false
      },
      {
        $set: {
          isActive: true,
          archivedAt: null
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!restoredParticipant) {
      return res.status(409).json({
        message: "Participant is no longer available for restoration"
      });
    }

    return res.status(200).json({
      message: "Participant restored successfully",
      participant: restoredParticipant
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to restore participant"
    });
  }
});

module.exports = router;


