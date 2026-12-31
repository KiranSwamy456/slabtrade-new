"use client";

import { FormEvent, useState, type RefObject } from "react";
import { BellRing, Check, Search, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/loading-button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { authStorage } from "@/lib/auth/auth-storage";
import { countryName, type SellingCountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";
import { countryAccessService } from "@/services/country-access.service";

import { CountryFlag } from "./CountryFlag";

const MAX_REASON = 500;

const REASON_IDEAS = [
  "We have a new quarry partner there",
  "We are opening a warehouse there",
  "Our buyers are asking for this stone",
];

interface CountryRequestFormProps {
  /** Countries that are neither allowed nor waiting for review, by name. */
  options: SellingCountryCode[];
  country: SellingCountryCode | null;
  onCountryChange: (code: SellingCountryCode | null) => void;
  reasonRef: RefObject<HTMLTextAreaElement | null>;
  onSent: () => void;
}

export function CountryRequestForm({
  options,
  country,
  onCountryChange,
  reasonRef,
  onSent,
}: CountryRequestFormProps) {
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const query = search.trim().toLowerCase();
  const matches = options.filter((code) =>
    countryName(code).toLowerCase().includes(query),
  );

  const pick = (code: SellingCountryCode) => {
    onCountryChange(code);
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!country) {
      setError("Please select a country.");
      return;
    }

    if (reason.trim().length < 5) {
      setError("Please tell us why, in at least 5 characters.");
      reasonRef.current?.focus();
      return;
    }

    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      setError("Please sign in again.");
      return;
    }

    setSending(true);
    setError("");

    try {
      await countryAccessService.createRequest(
        { country, reason: reason.trim() },
        accessToken,
      );
      toast.success("Request sent", {
        description: `We'll notify you when an admin reviews ${countryName(country)}.`,
      });
      setReason("");
      setSearch("");
      onCountryChange(null);
      onSent();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="border-b border-slate-200 bg-gradient-to-br from-primary/[0.07] to-transparent px-5 py-4">
        <h3 className="text-base font-semibold text-slate-900">
          Request another country
        </h3>
        <p className="mt-0.5 text-[13px] text-slate-600">
          Pick a country and tell us why you need it.
        </p>
      </div>

      {options.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-600">
          There are no more countries to request.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 p-5" noValidate>
          <fieldset disabled={sending} className="min-w-0">
            <legend className="mb-2 text-xs font-medium text-slate-700">
              Country
            </legend>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                aria-label="Search countries"
                placeholder="Search countries"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;

                  // Enter picks the only match instead of sending the form.
                  event.preventDefault();
                  if (matches.length === 1) pick(matches[0]!);
                }}
                className="h-9 pl-9 pointer-coarse:h-11"
              />
            </div>

            <RadioGroup
              name="request-country"
              aria-label="Country"
              value={country ?? ""}
              onValueChange={(code) => pick(code as SellingCountryCode)}
              className="mt-2.5 grid-cols-2"
            >
              {matches.map((code) => (
                <Label
                  key={code}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-[13px] font-medium transition-colors pointer-coarse:min-h-11 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary/30",
                    code === country
                      ? "border-primary bg-primary/[0.06] text-primary ring-1 ring-primary"
                      : "border-slate-200 text-slate-800 hover:border-primary/40 hover:bg-slate-50",
                  )}
                >
                  <RadioGroupItem value={code} className="absolute sr-only" />
                  <CountryFlag code={code} />
                  <span className="min-w-0 flex-1 leading-tight">
                    {countryName(code)}
                  </span>
                  {code === country && <Check className="size-4 shrink-0" />}
                </Label>
              ))}
            </RadioGroup>

            {matches.length === 0 && (
              <p
                role="status"
                className="rounded-xl border border-dashed border-slate-300 px-3 py-5 text-center text-[13px] text-slate-600"
              >
                No country found.
              </p>
            )}
          </fieldset>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <Label
                htmlFor="request-reason"
                className="text-xs text-slate-700"
              >
                Why do you need it?
              </Label>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {reason.length}/{MAX_REASON}
              </span>
            </div>
            <Textarea
              ref={reasonRef}
              id="request-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              maxLength={MAX_REASON}
              placeholder="A short reason helps us approve it faster"
              disabled={sending}
              className="min-h-20"
            />
            {reason === "" && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REASON_IDEAS.map((idea) => (
                  <Button
                    key={idea}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={sending}
                    onClick={() => {
                      setReason(idea);
                      setError("");
                      reasonRef.current?.focus();
                    }}
                    className="h-auto min-h-6.5 rounded-full border-slate-200 bg-slate-50 py-1 text-left text-xs font-normal whitespace-normal text-slate-700 hover:border-primary/40 hover:text-primary pointer-coarse:min-h-11"
                  >
                    {idea}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700"
            >
              {error}
            </p>
          )}

          <div>
            <LoadingButton
              type="submit"
              className="h-10 w-full pointer-coarse:h-11"
              loading={sending}
              loadingText="Sending..."
            >
              <Send className="size-4" />
              {country ? `Request ${countryName(country)}` : "Send request"}
            </LoadingButton>
            <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <BellRing className="size-3.5 shrink-0" />
              You&apos;ll get a notification when it&apos;s reviewed.
            </p>
          </div>
        </form>
      )}
    </Card>
  );
}
