import { NextFunction, Request, Response } from "express";

import { listNotificationsSchema } from "./notification.schema";
import { NotificationService } from "./notification.service";

export class NotificationController {
  private readonly notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  list = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.notificationService.list(
        req.user!.userId,
        listNotificationsSchema.parse(req.query),
      );

      res.status(200).json({
        success: true,
        message: "Notifications fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getUnreadCount = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.notificationService.getUnreadCount(
        req.user!.userId,
      );

      res.status(200).json({
        success: true,
        message: "Unread count fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  markRead = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.notificationService.markRead(
        req.user!.userId,
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Notification marked as read",
      });
    } catch (error) {
      next(error);
    }
  };

  markUnread = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.notificationService.markUnread(
        req.user!.userId,
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Notification marked as unread",
      });
    } catch (error) {
      next(error);
    }
  };

  delete = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.notificationService.delete(
        req.user!.userId,
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Notification deleted",
      });
    } catch (error) {
      next(error);
    }
  };

  markAllRead = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.notificationService.markAllRead(req.user!.userId);

      res.status(200).json({
        success: true,
        message: "All notifications marked as read",
      });
    } catch (error) {
      next(error);
    }
  };
}
