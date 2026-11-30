import { Router } from "express";
import {
  getOffers,
  createOffer,
  updateOffer,
  toggleOfferStatus,
  deleteOffer,
} from "../controllers/offer.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// All offer routes require authentication
router.use(protect);

router.route("/")
  .get(getOffers)
  .post(createOffer);

router.route("/:id")
  .put(updateOffer)
  .delete(deleteOffer);

router.patch("/:id/toggle", toggleOfferStatus);

export default router;

