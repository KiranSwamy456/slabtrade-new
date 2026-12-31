import { NextFunction, Request, Response } from "express";

import { listCountryRequestsSchema } from "./country-access.schema";
import { CountryAccessService } from "./country-access.service";

export class CountryAccessController {
  private readonly countryAccessService: CountryAccessService;

  constructor() {
    this.countryAccessService = new CountryAccessService();
  }

  getMine = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.getMine(req.user!.userId);

      res.status(200).json({
        success: true,
        message: "Countries fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getMyRequests = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.getMyRequests(
        req.user!.userId,
      );

      res.status(200).json({
        success: true,
        message: "Country requests fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  createRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.createRequest(
        req.user!.userId,
        req.body,
      );

      res.status(201).json({
        success: true,
        message: "Country request sent",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  cancelRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.cancelRequest(
        req.user!.userId,
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Country request cancelled",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  listRequests = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.listRequests(
        listCountryRequestsSchema.parse(req.query),
      );

      res.status(200).json({
        success: true,
        message: "Country requests fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getPendingCount = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = { count: await this.countryAccessService.getPendingCount() };

      res.status(200).json({
        success: true,
        message: "Pending count fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.getRequest(
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Country request fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  approveRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.approveRequest(
        req.user!.userId,
        req.params.id as string,
      );

      res.status(200).json({
        success: true,
        message: "Country request approved",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  rejectRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const data = await this.countryAccessService.rejectRequest(
        req.user!.userId,
        req.params.id as string,
        req.body.adminNote,
      );

      res.status(200).json({
        success: true,
        message: "Country request rejected",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  revokeAccess = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.countryAccessService.revokeAccess(
        req.user!.userId,
        req.params.vendorId as string,
        req.params.country as string,
      );

      res.status(200).json({
        success: true,
        message: "Country access revoked",
      });
    } catch (error) {
      next(error);
    }
  };

  setVendorCountry = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.countryAccessService.setRegisteredCountry(
        req.user!.userId,
        req.params.id as string,
        req.body.country,
      );

      res.status(200).json({
        success: true,
        message: "Vendor country updated",
      });
    } catch (error) {
      next(error);
    }
  };
}
