import { Router } from "express";
import {
  getStaff,
  createStaff,
  updateStaff,
  toggleStaffStatus,
  deleteStaff,
} from "../controllers/staff.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// Staff management endpoints are protected (store owner / admin)
router.use(protect);

router.route("/")
  .get(getStaff)
  .post(createStaff);

router.route("/:id")
  .put(updateStaff)
  .delete(deleteStaff);

router.patch("/:id/status", toggleStaffStatus);

export default router;

