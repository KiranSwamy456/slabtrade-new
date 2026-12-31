"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/loading-button";
import { Textarea } from "@/components/ui/textarea";
import { authStorage } from "@/lib/auth/auth-storage";
import { countryName } from "@/lib/countries";
import {
  countryAccessService,
  type AdminCountryRequest,
} from "@/services/country-access.service";

import { announceRequestsChanged } from "./pending-requests";

type Action = "approve" | "reject" | "revoke";

const DONE: Record<Action, string> = {
  approve: "Request approved",
  reject: "Request rejected",
  revoke: "Access revoked",
};

interface RequestActionsProps {
  request: AdminCountryRequest;
  /** Called after any attempt, to reload; the other admin may have been first. */
  onChanged: () => void;
}

/** Approve and Reject while pending; Revoke once approved. */
export function RequestActions({ request, onChanged }: RequestActionsProps) {
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const country = countryName(request.country);
  const vendor = request.vendor.name;

  const open = (next: Action) => {
    setAction(next);
    setNote("");
    setError("");
  };

  const handleConfirm = async () => {
    const accessToken = authStorage.getAccessToken();

    if (!action) {
      return;
    }

    if (!accessToken) {
      setError("Please sign in again.");
      return;
    }

    if (action === "reject" && note.trim().length < 5) {
      setError("Please give a reason, in at least 5 characters.");
      return;
    }

    setWorking(true);

    try {
      if (action === "approve") {
        await countryAccessService.approveRequest(request.id, accessToken);
      } else if (action === "reject") {
        await countryAccessService.rejectRequest(
          request.id,
          note.trim(),
          accessToken,
        );
      } else {
        await countryAccessService.revokeAccess(
          request.vendor.id,
          request.country,
          accessToken,
        );
      }

      toast.success(DONE[action], { description: `${vendor} · ${country}` });
    } catch (requestError) {
      toast.error("That didn't go through", {
        description:
          requestError instanceof Error
            ? requestError.message
            : "Something went wrong.",
      });
    }

    setWorking(false);
    setAction(null);
    announceRequestsChanged();
    onChanged();
  };

  const canRevoke = request.status === "Approved" && request.accessActive;

  if (request.status !== "Pending" && !canRevoke) {
    return null;
  }

  return (
    <>
      <div className="flex gap-2">
        {canRevoke ? (
          <Button
            variant="outline"
            size="sm"
            className="text-red-700 pointer-coarse:h-11"
            aria-label={`Revoke ${country} from ${vendor}`}
            onClick={() => open("revoke")}
          >
            Revoke
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              className="pointer-coarse:h-11"
              aria-label={`Approve ${country} for ${vendor}`}
              onClick={() => open("approve")}
            >
              Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="pointer-coarse:h-11"
              aria-label={`Reject ${country} for ${vendor}`}
              onClick={() => open("reject")}
            >
              Reject
            </Button>
          </>
        )}
      </div>

      <AlertDialog
        open={action !== null}
        onOpenChange={(next) => !next && !working && setAction(null)}
      >
        <AlertDialogContent className="max-w-[min(420px,calc(100vw-2rem))]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {action === "approve" && `Approve ${country}?`}
              {action === "reject" && `Reject ${country}?`}
              {action === "revoke" && `Revoke ${country}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {action === "approve" &&
                `${vendor} will be able to list slabs from ${country} right away.`}
              {action === "reject" &&
                `${vendor} will see your reason and can ask again.`}
              {action === "revoke" &&
                `${vendor} can't add or activate slabs from ${country} any more. Slabs already on sale stay live.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {action === "reject" && (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor={`reject-${request.id}`}
                className="text-xs text-slate-700"
              >
                Reason
              </Label>
              <Textarea
                id={`reject-${request.id}`}
                value={note}
                maxLength={500}
                onChange={(event) => {
                  setNote(event.target.value);
                  setError("");
                }}
                disabled={working}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={working}>Go back</AlertDialogCancel>
            <LoadingButton
              size="lg"
              loading={working}
              loadingText="Saving..."
              onClick={() => void handleConfirm()}
              className={
                action === "approve"
                  ? undefined
                  : "bg-red-600 text-white hover:bg-red-600/90"
              }
            >
              {action === "approve" && "Yes, approve"}
              {action === "reject" && "Reject request"}
              {action === "revoke" && "Yes, revoke"}
            </LoadingButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
