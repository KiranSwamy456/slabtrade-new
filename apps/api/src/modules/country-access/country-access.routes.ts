import { Router } from "express";

import { requireActiveUser } from "@common/middlewares/activeUserMiddleware";
import { authMiddleware } from "@common/middlewares/authMiddleware";
import { requireRole } from "@common/middlewares/roleMiddleware";
import { validate } from "@common/middlewares/validate";

import { CountryAccessController } from "./country-access.controller";
import {
  createCountryRequestSchema,
  rejectCountryRequestSchema,
} from "./country-access.schema";

const router: Router = Router();

const controller = new CountryAccessController();

router.use(authMiddleware, requireActiveUser);

// Vendor: always the signed-in vendor's own countries and requests.
router.get("/mine", requireRole("Vendor"), controller.getMine);

router.get("/requests/mine", requireRole("Vendor"), controller.getMyRequests);

router.post(
  "/requests",
  requireRole("Vendor"),
  validate(createCountryRequestSchema),
  controller.createRequest,
);

router.patch(
  "/requests/:id/cancel",
  requireRole("Vendor"),
  controller.cancelRequest,
);

// Admin
router.get("/requests", requireRole("Admin"), controller.listRequests);

router.get(
  "/requests/pending-count",
  requireRole("Admin"),
  controller.getPendingCount,
);

router.get("/requests/:id", requireRole("Admin"), controller.getRequest);

router.patch(
  "/requests/:id/approve",
  requireRole("Admin"),
  controller.approveRequest,
);

router.patch(
  "/requests/:id/reject",
  requireRole("Admin"),
  validate(rejectCountryRequestSchema),
  controller.rejectRequest,
);

router.delete(
  "/vendors/:vendorId/:country",
  requireRole("Admin"),
  controller.revokeAccess,
);

export default router;
