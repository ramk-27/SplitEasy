
const mongoose = require("mongoose");

const participantSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      immutable: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    type: {
      type: String,
      enum: ["registered", "manual"],
      required: true,
      default: "manual"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    archivedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Validate participant type and linked user
participantSchema.pre("validate", function () {
  if (this.type === "registered" && !this.user) {
    this.invalidate(
      "user",
      "Registered participants require a user account"
    );
  }

  if (this.type === "manual" && this.user) {
    this.invalidate(
      "user",
      "Manual participants cannot have a linked user account"
    );
  }
});

// Index for active and archived participants
participantSchema.index({
  group: 1,
  isActive: 1
});

// Prevent duplicate registered users within a group
participantSchema.index(
  {
    group: 1,
    user: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      user: {
        $type: "objectId"
      }
    }
  }
);

// Prevent duplicate participant names within a group
participantSchema.index(
  {
    group: 1,
    name: 1
  },
  {
    unique: true,
    collation: {
      locale: "en",
      strength: 2
    },
    name: "unique_participant_name_per_group"
  }
);

module.exports = mongoose.model(
  "Participant",
  participantSchema
);
