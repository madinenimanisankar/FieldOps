import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import Employee from "../models/Employee.js";
import Job from "../models/Job.js";

const jobStatuses = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled"
];

function result(data) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2)
      }
    ]
  };
}

function errorResult(message) {
  return {
    content: [{ type: "text", text: message }],
    isError: true
  };
}

export function createFieldOpsMcpServer(userId) {
  const server = new McpServer({
    name: "fieldops",
    version: "1.0.0"
  });

  // 1. CREATE JOB
  server.registerTool(
    "create_job",
    {
      description: "Create a new job for the authenticated FieldOps business.",
      inputSchema: {
        title: z.string().min(2),
        description: z.string().optional(),
        location: z.string().min(2),
        employeeId: z.string().optional(),
        scheduledDate: z.string().describe("ISO date and time"),
        amount: z.number().min(0)
      }
    },
    async ({ title, description, location, employeeId, scheduledDate, amount }) => {
      try {
        const date = new Date(scheduledDate);

        if (Number.isNaN(date.getTime())) {
          return errorResult("Invalid scheduled date.");
        }

        if (employeeId) {
          const employee = await Employee.findOne({
            _id: employeeId,
            userId,
            status: "Active"
          });

          if (!employee) {
            return errorResult("Active employee not found in this business.");
          }
        }

        const job = await Job.create({
          userId,
          title,
          description: description || "",
          location,
          employeeId: employeeId || null,
          scheduledDate: date,
          amount,
          status: "Pending"
        });

        return result({
          success: true,
          message: "Job created successfully",
          job
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 2. LIST JOBS
  server.registerTool(
    "list_jobs",
    {
      description: "List jobs belonging to the authenticated FieldOps business.",
      inputSchema: {
        status: z.enum(jobStatuses).optional()
      }
    },
    async ({ status }) => {
      try {
        const filter = { userId };

        if (status) {
          filter.status = status;
        }

        const jobs = await Job.find(filter)
          .populate("employeeId", "name phone role")
          .sort({ createdAt: -1 })
          .lean();

        return result({
          success: true,
          count: jobs.length,
          jobs
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 3. UPDATE JOB
  server.registerTool(
    "update_job",
    {
      description: "Update a job's details or status using its job ID.",
      inputSchema: {
        jobId: z.string(),
        title: z.string().min(2).optional(),
        description: z.string().optional(),
        location: z.string().min(2).optional(),
        scheduledDate: z.string().optional(),
        amount: z.number().min(0).optional(),
        status: z.enum(jobStatuses).optional()
      }
    },
    async ({ jobId, ...input }) => {
      try {
        const updates = { ...input };

        if (updates.scheduledDate) {
          const date = new Date(updates.scheduledDate);

          if (Number.isNaN(date.getTime())) {
            return errorResult("Invalid scheduled date.");
          }

          updates.scheduledDate = date;
        }

        if (Object.keys(updates).length === 0) {
          return errorResult("Provide at least one field to update.");
        }

        const job = await Job.findOneAndUpdate(
          { _id: jobId, userId },
          { $set: updates },
          { new: true, runValidators: true }
        ).populate("employeeId", "name phone role");

        if (!job) {
          return errorResult("Job not found in this business.");
        }

        return result({
          success: true,
          message: "Job updated successfully",
          job
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 4. ASSIGN EMPLOYEE
  server.registerTool(
    "assign_employee",
    {
      description: "Assign an active employee to an existing job.",
      inputSchema: {
        jobId: z.string(),
        employeeId: z.string()
      }
    },
    async ({ jobId, employeeId }) => {
      try {
        const employee = await Employee.findOne({
          _id: employeeId,
          userId,
          status: "Active"
        });

        if (!employee) {
          return errorResult("Active employee not found in this business.");
        }

        const job = await Job.findOneAndUpdate(
          { _id: jobId, userId },
          { $set: { employeeId } },
          { new: true, runValidators: true }
        ).populate("employeeId", "name phone role");

        if (!job) {
          return errorResult("Job not found in this business.");
        }

        return result({
          success: true,
          message: "Employee assigned successfully",
          job
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 5. UPDATE JOB STATUS
  server.registerTool(
    "update_job_status",
    {
      description: "Change the status of an existing job.",
      inputSchema: {
        jobId: z.string(),
        status: z.enum(jobStatuses)
      }
    },
    async ({ jobId, status }) => {
      try {
        const job = await Job.findOneAndUpdate(
          { _id: jobId, userId },
          { $set: { status } },
          { new: true, runValidators: true }
        );

        if (!job) {
          return errorResult("Job not found in this business.");
        }

        return result({
          success: true,
          message: "Job status updated successfully",
          job
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 6. CREATE EMPLOYEE
  server.registerTool(
    "create_employee",
    {
      description: "Create an employee in the authenticated FieldOps business.",
      inputSchema: {
        name: z.string().min(2),
        phone: z.string().optional(),
        role: z.string().optional()
      }
    },
    async ({ name, phone, role }) => {
      try {
        const employee = await Employee.create({
          userId,
          name: name.trim(),
          phone: phone || "",
          role: role || "Field Staff",
          status: "Active"
        });

        return result({
          success: true,
          message: "Employee created successfully",
          employee
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  // 7. LIST EMPLOYEES
  server.registerTool(
    "list_employees",
    {
      description: "List employees belonging to the authenticated FieldOps business.",
      inputSchema: {
        status: z.enum(["Active", "Inactive"]).optional()
      }
    },
    async ({ status }) => {
      try {
        const filter = { userId };

        if (status) {
          filter.status = status;
        }

        const employees = await Employee.find(filter)
          .sort({ createdAt: -1 })
          .lean();

        return result({
          success: true,
          count: employees.length,
          employees
        });
      } catch (error) {
        return errorResult(error.message);
      }
    }
  );

  return server;
}