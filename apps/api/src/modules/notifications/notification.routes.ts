import { Router } from "express";

import { requireActiveUser } from "@common/middlewares/activeUserMiddleware";
import { authMiddleware } from "@common/middlewares/authMiddleware";

import { NotificationController } from "./notification.controller";

const router: Router = Router();

const notificationController = new NotificationController();

// Every route works on the signed-in user's own notifications only.
router.use(authMiddleware, requireActiveUser);

router.get("/", notificationController.list);

router.get("/unread-count", notificationController.getUnreadCount);

router.patch("/read-all", notificationController.markAllRead);

router.patch("/:id/read", notificationController.markRead);

router.patch("/:id/unread", notificationController.markUnread);

router.delete("/:id", notificationController.delete);

export default router;
