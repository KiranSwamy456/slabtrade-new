import { Router } from "express";

import { requireActiveUser } from "@common/middlewares/activeUserMiddleware";
import { authMiddleware } from "@common/middlewares/authMiddleware";
import { requireRole } from "@common/middlewares/roleMiddleware";
import { validate } from "@common/middlewares/validate";

import { CountryAccessController } from "@modules/country-access/country-access.controller";
import { setVendorCountrySchema } from "@modules/country-access/country-access.schema";

import { UserController } from "./user.controller";
import { createUserSchema, updateUserStatusSchema } from "./user.schema";

const router: Router = Router();

const userController = new UserController();
const countryAccessController = new CountryAccessController();

router.get("/", authMiddleware, requireRole("Admin"), userController.getUsers);

router.post(
  "/",
  authMiddleware,
  requireRole("Admin"),
  validate(createUserSchema),
  userController.createUser,
);

router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("Admin"),
  validate(updateUserStatusSchema),
  userController.updateStatus,
);

router.patch(
  "/:id/country",
  authMiddleware,
  requireRole("Admin"),
  requireActiveUser,
  validate(setVendorCountrySchema),
  countryAccessController.setVendorCountry,
);

export default router;
