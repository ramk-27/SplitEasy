const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const InviteLink = require("../models/InviteLink");
const Group = require("../models/Group");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all invitation link routes
router.use(authMiddleware);

// Hash invitation credentials
const hashValue = (value) => {
  return crypto
    .createHash("sha256")
    .update(value)
    .digest("hex");
};

// CREATE INVITATION LINK AND CODE
router.post("/", async (req, res) => {
  try {
    const {
      groupId,
      maxUses = 10,
      expiresInDays = 7
    } = req.body || {};

    // Validate group ID
    if (
      typeof groupId !== "string" ||
      !mongoose.isValidObjectId(groupId)
    ) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // Validate usage limit
    if (
      !Number.isInteger(maxUses) ||
      maxUses < 1 ||
      maxUses > 100
    ) {
      return res.status(400).json({
        message: "Maximum uses must be between 1 and 100"
      });
    }

    // Validate expiration
    if (
      !Number.isInteger(expiresInDays) ||
      expiresInDays < 1 ||
      expiresInDays > 30
    ) {
      return res.status(400).json({
        message: "Expiration must be between 1 and 30 days"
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

    // Generate secure invitation token
    const token = crypto
      .randomBytes(32)
      .toString("hex");

    // Generate secure invitation code
    const code = crypto
      .randomBytes(16)
      .toString("hex")
      .toUpperCase();

    // Calculate expiration date
    const expiresAt = new Date(
      Date.now() +
      expiresInDays * 24 * 60 * 60 * 1000
    );

    // Store only hashed credentials
    const inviteLink = await InviteLink.create({
      group: groupId,
      createdBy: req.userId,
      tokenHash: hashValue(token),
      codeHash: hashValue(code),
      expiresAt,
      maxUses
    });

    // Return original credentials only once
    return res.status(201).json({
      message: "Invitation link created successfully",
      invitation: {
        id: inviteLink._id,
        groupId: group._id,
        groupName: group.name,
        token,
        code,
        expiresAt: inviteLink.expiresAt,
        maxUses: inviteLink.maxUses,
        usedCount: inviteLink.usedCount,
        isActive: inviteLink.isActive
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Unable to generate unique invitation. Please retry."
      });
    }

    return res.status(500).json({
      message: "Failed to create invitation link"
    });
  }
});

// GET GENERATED INVITATION LINKS
router.get("/group/:groupId", async (req, res) => {
  try {
    const { groupId } = req.params;

    // Validate group ID
    if (!mongoose.isValidObjectId(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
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

    // Retrieve invitation links without credentials
    const invitations = await InviteLink.find({
      group: groupId
    })
      .select(
        "_id group createdBy expiresAt maxUses usedCount isActive revokedAt createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();

    // Calculate current invitation status
    const results = invitations.map((invite) => {
      let status = "active";

      if (!invite.isActive) {
        status = "revoked";
      } else if (invite.expiresAt <= now) {
        status = "expired";
      } else if (invite.usedCount >= invite.maxUses) {
        status = "limit_reached";
      }

      return {
        ...invite,
        status,
        remainingUses: Math.max(
          0,
          invite.maxUses - invite.usedCount
        )
      };
    });

    return res.status(200).json(results);

  } catch (error) {
    return res.status(500).json({
      message: "Failed to retrieve invitation links"
    });
  }
});

// JOIN GROUP USING INVITATION TOKEN OR CODE
router.post("/join", async (req, res) => {
  const { token, code } = req.body || {};

  const hasToken = typeof token === "string";
  const hasCode = typeof code === "string";

  // Require exactly one invitation credential
  if (hasToken === hasCode) {
    return res.status(400).json({
      message: "Provide either an invitation token or code"
    });
  }

  let credentialQuery;

  if (hasToken) {
    if (!/^[a-fA-F0-9]{64}$/.test(token.trim())) {
      return res.status(400).json({
        message: "Invalid invitation token"
      });
    }

    credentialQuery = {
      tokenHash: hashValue(token.trim().toLowerCase())
    };
  } else {
    if (!/^[a-fA-F0-9]{32}$/.test(code.trim())) {
      return res.status(400).json({
        message: "Invalid invitation code"
      });
    }

    credentialQuery = {
      codeHash: hashValue(code.trim().toUpperCase())
    };
  }

  let session;
  let joinedGroup;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const now = new Date();

      // Find a valid invitation
      const invite = await InviteLink.findOne({
        ...credentialQuery,
        isActive: true,
        expiresAt: { $gt: now },
        $expr: {
          $lt: ["$usedCount", "$maxUses"]
        }
      }).session(session);

      if (!invite) {
        const error = new Error(
          "Invitation is invalid, expired, revoked or fully used"
        );
        error.status = 404;
        throw error;
      }

      // Find the associated group
      const group = await Group.findById(
        invite.group
      ).session(session);

      if (!group) {
        const error = new Error("Group not found");
        error.status = 404;
        throw error;
      }

      // Prevent duplicate membership
      const alreadyMember = group.members.some(
        (member) => member.user.equals(req.userId)
      );

      if (alreadyMember) {
        const error = new Error(
          "You are already a member of this group"
        );
        error.status = 409;
        throw error;
      }

      // Atomically consume one invitation use
      const usageResult = await InviteLink.updateOne(
        {
          _id: invite._id,
          isActive: true,
          expiresAt: { $gt: new Date() },
          $expr: {
            $lt: ["$usedCount", "$maxUses"]
          }
        },
        {
          $inc: { usedCount: 1 }
        },
        { session }
      );

      if (usageResult.modifiedCount !== 1) {
        const error = new Error(
          "Invitation is no longer available"
        );
        error.status = 409;
        throw error;
      }

      // Add authenticated user to the group
      const membershipResult = await Group.updateOne(
        {
          _id: group._id,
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

      if (membershipResult.modifiedCount !== 1) {
        const error = new Error(
          "Unable to add group membership"
        );
        error.status = 409;
        throw error;
      }

      joinedGroup = {
        id: group._id,
        name: group.name,
        role: "member"
      };
    });

    return res.status(200).json({
      message: "Group joined successfully",
      group: joinedGroup
    });

  } catch (error) {
    if (error.status === 404 || error.status === 409) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to join group"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// REVOKE INVITATION LINK
router.patch("/:id/revoke", async (req, res) => {
  try {
    const { id } = req.params;

    // Validate invitation ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid invitation ID"
      });
    }

    // Find invitation
    const invitation = await InviteLink.findById(id);

    if (!invitation) {
      return res.status(404).json({
        message: "Invitation not found or access denied"
      });
    }

    // Verify group admin permissions
    const group = await Group.findOne({
      _id: invitation.group,
      members: {
        $elemMatch: {
          user: req.userId,
          role: "admin"
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Invitation not found or access denied"
      });
    }

    // Revoke the invitation
    const revokedInvitation =
      await InviteLink.findOneAndUpdate(
        {
          _id: id,
          group: group._id,
          isActive: true
        },
        {
          $set: {
            isActive: false,
            revokedAt: new Date()
          }
        },
        {
          returnDocument: "after",
          runValidators: true
        }
      );

    if (!revokedInvitation) {
      return res.status(409).json({
        message: "Invitation is already revoked"
      });
    }

    return res.status(200).json({
      message: "Invitation link revoked successfully",
      invitation: {
        id: revokedInvitation._id,
        isActive: revokedInvitation.isActive,
        revokedAt: revokedInvitation.revokedAt
      }
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to revoke invitation link"
    });
  }
});

module.exports = router;