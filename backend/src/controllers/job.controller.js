
import mongoose from "mongoose";
import Job from "../models/Job.js";
import Employee from "../models/Employee.js";

// Create a job
export const createJob = async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      employeeId,
      scheduledDate,
      amount
    } = req.body;

    if (!title || !location || !scheduledDate || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: "Title, location, scheduled date and amount are required"
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) < 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid non-negative number"
      });
    }

    const date = new Date(scheduledDate);

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid scheduled date"
      });
    }

    if (employeeId) {
      if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID"
        });
      }

      const employee = await Employee.findOne({
        _id: employeeId,
        userId: req.userId,
        status: "Active"
      });

      if (!employee) {
        return res.status(400).json({
          success: false,
          message: "Active employee not found"
        });
      }
    }

    const job = await Job.create({
      userId: req.userId,
      title: title.trim(),
      description: description || "",
      location: location.trim(),
      employeeId: employeeId || null,
      scheduledDate: date,
      amount: Number(amount)
    });

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      job
    });
  } catch (error) {
    console.error("Create job error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create job"
    });
  }
};

// Get all jobs belonging to the logged-in business
export const getJobs = async (req, res) => {
  try {
    const filter = { userId: req.userId };

    if (req.query.status) {
      const allowedStatuses = [
        "Pending",
        "In Progress",
        "Completed",
        "Cancelled"
      ];

      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid job status"
        });
      }

      filter.status = req.query.status;
    }

    const jobs = await Job.find(filter)
      .populate("employeeId", "name phone role")
      .sort({ scheduledDate: 1 });

    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs
    });
  } catch (error) {
    console.error("Get jobs error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch jobs"
    });
  }
};

// Update a job
export const updateJob = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "location",
      "employeeId",
      "scheduledDate",
      "amount",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update"
      });
    }

    if (updates.title !== undefined) {
      if (typeof updates.title !== "string" || !updates.title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Job title cannot be empty"
        });
      }
      updates.title = updates.title.trim();
    }

    if (updates.location !== undefined) {
      if (typeof updates.location !== "string" || !updates.location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Location cannot be empty"
        });
      }
      updates.location = updates.location.trim();
    }

    if (updates.amount !== undefined) {
      if (!Number.isFinite(Number(updates.amount)) || Number(updates.amount) < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid job amount"
        });
      }
      updates.amount = Number(updates.amount);
    }

    if (updates.scheduledDate !== undefined) {
      const date = new Date(updates.scheduledDate);
      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid scheduled date"
        });
      }
      updates.scheduledDate = date;
    }

    if (updates.employeeId) {
      if (!mongoose.Types.ObjectId.isValid(updates.employeeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID"
        });
      }

      const employee = await Employee.findOne({
        _id: updates.employeeId,
        userId: req.userId,
        status: "Active"
      });

      if (!employee) {
        return res.status(400).json({
          success: false,
          message: "Active employee not found"
        });
      }
    }

    const validStatuses = [
      "Pending",
      "In Progress",
      "Completed",
      "Cancelled"
    ];

    if (
      updates.status !== undefined &&
      !validStatuses.includes(updates.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status"
      });
    }

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("employeeId", "name phone role");

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Job updated successfully",
      job
    });
  } catch (error) {
    console.error("Update job error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update job"
    });
  }
};

// Delete a job
export const deleteJob = async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Job deleted successfully"
    });
  } catch (error) {
    console.error("Delete job error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete job"
    });
  }
};
