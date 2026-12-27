const mongoose = require("mongoose");

const inviteLinkSchema = new mongoose.Schema(
  {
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
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false
    },

    codeHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false
    },

    expiresAt: {
      type: Date,
      required: true,
      default: () =>
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },

    maxUses: {
      type: Number,
      default: 10,
      min: 1,
      max: 100,
      validate: Number.isInteger
    },

    usedCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger
    },

    isActive: {
      type: Boolean,
      default: true
    },

    revokedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

inviteLinkSchema.index({
  group: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "InviteLink",
  inviteLinkSchema
);