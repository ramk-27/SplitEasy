const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      immutable: true
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    invitedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "expired"],
      default: "pending"
    },

    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      )
    },

    respondedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate pending invitations
invitationSchema.index(
  {
    group: 1,
    invitedUser: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "pending"
    }
  }
);

// Retrieve invitations for a particular user
invitationSchema.index({
  invitedUser: 1,
  status: 1
});

module.exports = mongoose.model(
  "Invitation",
  invitationSchema
);