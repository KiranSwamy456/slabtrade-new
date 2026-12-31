import { NextFunction, Request, Response } from "express";

import { UnauthorizedError } from "@common/errors";
import { prisma } from "@database/prisma";

/**
 * Checks the signed-in account in the database, not just its token. Tokens
 * stay valid for days, so without this a deactivated user, or one whose role
 * changed, could keep acting. Use after authMiddleware.
 */
export const requireActiveUser = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user?.userId ?? "" },
      select: {
        isActive: true,
        deletedAt: true,
        role: { select: { name: true } },
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.deletedAt ||
      user.role?.name !== req.user?.role
    ) {
      throw new UnauthorizedError("Your account is not active. Sign in again.");
    }

    next();
  } catch (error) {
    next(error);
  }
};
