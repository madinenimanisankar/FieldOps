
import Employee from "../models/Employee.js";
import Job from "../models/Job.js";

export const createEmployee = async (req, res) => {
  try {
    const { name, phone, role } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee name is required"
      });
    }

    const employee = await Employee.create({
      userId: req.userId,
      name: name.trim(),
      phone,
      role: role || "Field Staff"
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      employee
    });
  } catch (error) {
    console.error("Create employee error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create employee"
    });
  }
};

export const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({
      userId: req.userId
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: employees.length,
      employees
    });
  } catch (error) {
    console.error("Get employees error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch employees"
    });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { name, phone, role, status } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Employee name cannot be empty"
        });
      }
      updates.name = name.trim();
    }

    if (phone !== undefined) updates.phone = phone;
    if (role !== undefined) updates.role = role;
    if (status !== undefined) updates.status = status;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update"
      });
    }

    const employee = await Employee.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.userId
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      employee
    });
  } catch (error) {
    console.error("Update employee error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update employee"
    });
  }
};

export const deleteEmployee = async (req, res) => {
  try {
    // Find employee belonging to the logged-in business.
    const employee = await Employee.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      });
    }

    // Check whether this employee has active jobs.
    const activeJob = await Job.findOne({
      userId: req.userId,
      employeeId: employee._id,
      status: {
        $in: ["Pending", "In Progress"]
      }
    });

    // Do not delete employees with active assignments.
    if (activeJob) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete this employee because they have Pending or In Progress jobs. Reassign or complete those jobs first."
      });
    }

    // Delete only after the active-job check succeeds.
    await Employee.deleteOne({
      _id: employee._id,
      userId: req.userId
    });

    return res.status(200).json({
      success: true,
      message: "Employee deleted successfully"
    });
  } catch (error) {
    console.error("Delete employee error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete employee"
    });
  }
};
