const express = require("express");
const mongoose = require("mongoose");

const Invitation = require("../models/Invitation");
const Group = require("../models/Group");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all invitation routes
router.use(authMiddleware);

// SEND EMAIL-BASED INVITATION
router.post("/", async (req, res) => {
  try {
    const { groupId, email } = req.body || {};

    // Validate group ID
    if (
      typeof groupId !== "string" ||
      !mongoose.isValidObjectId(groupId)
    ) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // Validate email
    if (
      typeof email !== "string" ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "A valid email address is required"
      });
    }

    // Verify group admin permissions
    const group = await Group.findOne({
      _id: groupId,
      members: {
        $elemMatch: {
          user: req.userId,
          role: "admin"
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied"
      });
    }

    // Find registered recipient
    const invitedUser = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!invitedUser) {
      return res.status(404).json({
        message: "Registered user not found"
      });
    }

    // Prevent self-invitations
    if (invitedUser._id.equals(req.userId)) {
      return res.status(400).json({
        message: "You cannot invite yourself"
      });
    }

    // Check existing group membership
    const alreadyMember = group.members.some(
      (member) => member.user.equals(invitedUser._id)
    );

    if (alreadyMember) {
      return res.status(400).json({
        message: "User is already a group member"
      });
    }

    // Mark old invitations as expired
    await Invitation.updateMany(
      {
        group: groupId,
        invitedUser: invitedUser._id,
        status: "pending",
        expiresAt: { $lte: new Date() }
      },
      {
        $set: { status: "expired" }
      }
    );

    // Check for existing pending invitation
    const existingInvitation = await Invitation.findOne({
      group: groupId,
      invitedUser: invitedUser._id,
      status: "pending"
    });

    if (existingInvitation) {
      return res.status(409).json({
        message: "A pending invitation already exists"
      });
    }

    // Create invitation
    const invitation = await Invitation.create({
      group: groupId,
      invitedBy: req.userId,
      invitedUser: invitedUser._id
    });

    res.status(201).json({
      message: "Invitation sent successfully",
      invitation
    });

  } catch (error) {
    // Handle concurrent duplicate invitations
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A pending invitation already exists"
      });
    }

    res.status(500).json({
      message: "Failed to send invitation"
    });
  }
});

// GET RECEIVED PENDING INVITATIONS
router.get("/", async (req, res) => {
  try {
    const now = new Date();

    // Update expired invitations
    await Invitation.updateMany(
      {
        invitedUser: req.userId,
        status: "pending",
        expiresAt: { $lte: now }
      },
      {
        $set: { status: "expired" }
      }
    );

    // Retrieve valid pending invitations
    const invitations = await Invitation.find({
      invitedUser: req.userId,
      status: "pending",
      expiresAt: { $gt: now }
    })
      .populate("group", "name description")
      .populate("invitedBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(invitations);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve invitations"
    });
  }
});
// ACCEPT INVITATION
router.patch("/:id/accept", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: "Invalid invitation ID"
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const now = new Date();

      const invitation = await Invitation.findOne({
        _id: req.params.id,
        invitedUser: req.userId,
        status: "pending",
        expiresAt: { $gt: now }
      }).session(session);

      if (!invitation) {
        const error = new Error(
          "Invitation not found or expired"
        );
        error.status = 404;
        throw error;
      }

      await Group.updateOne(
        {
          _id: invitation.group,
          "members.user": { $ne: req.userId }
        },
        {
          $push: {
            members: {
              user: req.userId,
              role: "member",
              joinedAt: now
            }
          }
        },
        { session }
      );

      const group = await Group.findOne({
        _id: invitation.group,
        "members.user": req.userId
      }).session(session);

      if (!group) {
        const error = new Error("Group not found");
        error.status = 404;
        throw error;
      }

      invitation.status = "accepted";
      invitation.respondedAt = now;

      await invitation.save({ session });
    });

    return res.status(200).json({
      message: "Invitation accepted successfully"
    });

  } catch (error) {
    if (error.status === 404) {
      return res.status(404).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to accept invitation"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// REJECT INVITATION
router.patch("/:id/reject", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid invitation ID"
      });
    }

    const now = new Date();

    const invitation = await Invitation.findOneAndUpdate(
      {
        _id: req.params.id,
        invitedUser: req.userId,
        status: "pending",
        expiresAt: { $gt: now }
      },
      {
        $set: {
          status: "rejected",
          respondedAt: now
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!invitation) {
      return res.status(404).json({
        message: "Invitation not found or expired"
      });
    }

    return res.status(200).json({
      message: "Invitation rejected successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to reject invitation"
    });
  }
});

module.exports = router;
