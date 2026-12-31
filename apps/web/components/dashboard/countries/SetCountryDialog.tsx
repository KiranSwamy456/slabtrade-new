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
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/loading-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { authStorage } from "@/lib/auth/auth-storage";
import { SELLING_COUNTRY_CODES, countryName } from "@/lib/countries";
import { userService, type UserListItem } from "@/services/user.service";

interface SetCountryDialogProps {
  vendor: UserListItem;
  onClose: () => void;
  onSaved: (country: string) => void;
}

/** Sets a vendor's registered country. */
export function SetCountryDialog({
  vendor,
  onClose,
  onSaved,
}: SetCountryDialogProps) {
  const [country, setCountry] = useState(vendor.country ?? "");
  const [saving, setSaving] = useState(false);
  const name = `${vendor.firstName} ${vendor.lastName ?? ""}`.trim();

  const handleSave = async () => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      toast.error("Authentication required", {
        description: "Please sign in again.",
      });
      return;
    }

    setSaving(true);

    try {
      await userService.setVendorCountry(vendor.id, country, accessToken);
      toast.success("Country saved", {
        description: `${name} · ${countryName(country)}`,
      });
      onSaved(country);
    } catch (error) {
      toast.error("Couldn't save the country", {
        description:
          error instanceof Error ? error.message : "Something went wrong.",
      });
      setSaving(false);
    }
  };

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent className="max-w-[min(420px,calc(100vw-2rem))]">
        <AlertDialogHeader>
          <AlertDialogTitle>Registered country for {name}</AlertDialogTitle>
          <AlertDialogDescription>
            {vendor.country
              ? `Now ${countryName(vendor.country)}. After a change they can't add or activate slabs from there; slabs on sale stay live.`
              : "They can upload slabs from this country as soon as you save."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vendor-country" className="text-xs text-slate-700">
            Country
          </Label>
          <Select value={country} onValueChange={setCountry} disabled={saving}>
            <SelectTrigger
              id="vendor-country"
              className="w-full data-[size=default]:h-9 pointer-coarse:data-[size=default]:h-11"
            >
              <SelectValue placeholder="Select a country" />
            </SelectTrigger>
            <SelectContent position="popper">
              {SELLING_COUNTRY_CODES.map((code) => (
                <SelectItem key={code} value={code}>
                  {countryName(code)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
          <LoadingButton
            size="lg"
            loading={saving}
            loadingText="Saving..."
            disabled={!country || country === vendor.country}
            onClick={() => void handleSave()}
          >
            Save country
          </LoadingButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
