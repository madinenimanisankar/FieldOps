
import express from "express";
import {
  createEmployee,
  getEmployees,
  updateEmployee,
  deleteEmployee
} from "../controllers/employee.controller.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.post("/", createEmployee);
router.get("/", getEmployees);
router.put("/:id", updateEmployee);
router.delete("/:id", deleteEmployee);

export default router;
