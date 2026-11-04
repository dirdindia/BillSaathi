import { Router } from "express";
import { getShopSettings, updateShopSettings } from "../controllers/shop.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// All shop settings routes require authentication
router.use(protect);

router.route("/current")
  .get(getShopSettings)
  .put(updateShopSettings);

export default router;

