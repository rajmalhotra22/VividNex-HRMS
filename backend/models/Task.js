const mongoose = require("mongoose")

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    }
  },
  {
    timestamps: true
  }
)

const activitySchema = new mongoose.Schema(
  {
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    action: {
      type: String,
      required: true
    },

    timestamp: {
      type: Date,
      default: Date.now
    }
  }
)

const taskSchema = new mongoose.Schema(
  {
    taskId: {
      type: String,
      required: true,
      unique: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 5000
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    onboardingChecklist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OnboardingChecklist"
    },

    department: {
      type: String,
      default: "Unassigned"
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium"
    },

    status: {
      type: String,

      enum: [
        "To Do",
        "In Progress",
        "In Review",
        "Completed"
      ],

      default: "To Do"
    },

    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },

    startDate: {
      type: Date,
      required: true
    },

    dueDate: {
      type: Date,
      required: true
    },

    completedAt: {
      type: Date,
      default: null
    },

    comments: {
      type: [commentSchema],
      default: []
    },

    activities: {
      type: [activitySchema],
      default: []
    },

    handoverHistory: [{
      offboarding: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Offboarding",
        required: true
      },
      previousAssignee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
      },
      newAssignee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
      },
      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
      },
      approvedAt: {
        type: Date,
        default: Date.now
      }
    }],

    isDeleted: {
      type: Boolean,
      default: false
    }
  },

  {
    timestamps: true
  }
)

taskSchema.index({
  assignedTo: 1,
  isDeleted: 1,
  status: 1
})

taskSchema.index({
  department: 1,
  isDeleted: 1
})

taskSchema.index({
  dueDate: 1
})

taskSchema.index({ onboardingChecklist: 1 }, { unique: true, sparse: true })
taskSchema.index({ "handoverHistory.offboarding": 1 })

module.exports = mongoose.models.Task || mongoose.model("Task", taskSchema)