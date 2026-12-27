
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "../.env")
});

const Expense = require("../models/Expense");
const Group = require("../models/Group");
const User = require("../models/User");

const groupId = process.env.MIGRATION_GROUP_ID;
const ownerId = process.env.MIGRATION_OWNER_ID;
const backupFile = process.env.MIGRATION_BACKUP_FILE;

const applyChanges = process.argv.includes("--apply");

function normalizeExpense(expense) {
  return {
    _id: String(expense._id),
    description: expense.description,
    amount: expense.amount,
    paidBy: expense.paidBy,
    category: expense.category,
    date: expense.date,
    notes: expense.notes ?? "",
    clientId: expense.clientId ?? null,
    createdAt: new Date(expense.createdAt).toISOString(),
    updatedAt: new Date(expense.updatedAt).toISOString()
  };
}

async function migrateExpenses() {
  let session;

  try {
    if (
      !mongoose.isValidObjectId(groupId) ||
      !mongoose.isValidObjectId(ownerId)
    ) {
      throw new Error("Invalid group ID or owner ID.");
    }

    if (!backupFile || !fs.existsSync(backupFile)) {
      throw new Error("Expense backup file not found.");
    }

    const backup = JSON.parse(
      fs.readFileSync(backupFile, "utf8")
        .replace(/^\uFEFF/, "")
    );

    if (!Array.isArray(backup) || backup.length === 0) {
      throw new Error("Backup must contain expense records.");
    }

    const backupIds = backup.map((expense) => {
      if (!mongoose.isValidObjectId(expense._id)) {
        throw new Error("Invalid expense ID in backup.");
      }

      return String(expense._id);
    });

    if (new Set(backupIds).size !== backupIds.length) {
      throw new Error("Duplicate expense IDs in backup.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const owner = await User.findById(ownerId)
        .session(session);

      if (!owner) {
        throw new Error("Permanent user account not found.");
      }

      const group = await Group.findById(groupId)
        .session(session);

      if (!group) {
        throw new Error("Target group not found.");
      }

      const isPrivateOwnerGroup =
        String(group.createdBy) === ownerId &&
        group.members.length === 1 &&
        String(group.members[0].user) === ownerId &&
        group.members[0].role === "admin";

      if (!isPrivateOwnerGroup) {
        throw new Error(
          "Group ownership or privacy verification failed."
        );
      }

      console.log("Group ownership verified.");
      console.log("Target group:", group.name);

      const legacyExpenses = await Expense.collection
        .find(
          {
            group: null,
            createdBy: null
          },
          { session }
        )
        .toArray();

      if (legacyExpenses.length !== backup.length) {
        throw new Error(
          "Legacy expense count does not match backup."
        );
      }

      const backupMap = new Map(
        backup.map((expense) => [
          String(expense._id),
          normalizeExpense(expense)
        ])
      );

      for (const expense of legacyExpenses) {
        const savedExpense = backupMap.get(
          String(expense._id)
        );

        if (
          !savedExpense ||
          JSON.stringify(normalizeExpense(expense)) !==
            JSON.stringify(savedExpense)
        ) {
          throw new Error(
            "Backup mismatch for expense: " + expense._id
          );
        }
      }

      const totalAmount = legacyExpenses.reduce(
        (sum, expense) => sum + expense.amount,
        0
      );

      console.log("Backup verification passed.");
      console.log("Expenses to migrate:", legacyExpenses.length);
      console.log("Total expense amount:", totalAmount);

      if (!applyChanges) {
        console.log("DRY RUN SUCCESSFUL.");
        console.log("No database records were modified.");
        return;
      }

      const result = await Expense.collection.updateMany(
        {
          _id: {
            $in: backupIds.map(
              (id) => new mongoose.Types.ObjectId(id)
            )
          },
          group: null,
          createdBy: null
        },
        {
          $set: {
            group: new mongoose.Types.ObjectId(groupId),
            createdBy: new mongoose.Types.ObjectId(ownerId)
          }
        },
        { session }
      );

      if (
        result.matchedCount !== backup.length ||
        result.modifiedCount !== backup.length
      ) {
        throw new Error(
          "Migration count mismatch. Transaction aborted."
        );
      }

      console.log("Expenses migrated:", result.modifiedCount);
    });

    if (applyChanges) {
      console.log("MIGRATION COMPLETED SUCCESSFULLY.");
    }

  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;

  } finally {
    if (session) {
      await session.endSession();
    }

    await mongoose.disconnect();
  }
}

migrateExpenses();
