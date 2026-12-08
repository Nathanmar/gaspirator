import { AlertDialog } from "@base-ui/react/alert-dialog";
import { LoaderCircle } from "lucide-react";
import { type ReactElement, type ReactNode, useId, useState } from "react";

import { FormAlert } from "@/components/form-controls";
import { errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";

// Bounds of `ReasonInput` in the full contract.
const REASON_MIN = 3;
const REASON_MAX = 500;

const CONFIRM_TONES = {
	lime: "bg-lime text-ink",
	tomato: "bg-tomato text-ink",
};

type ConfirmDialogProps = {
	// The button that opens the dialog.
	trigger: ReactElement;
	title: string;
	description: ReactNode;
	confirmLabel: string;
	tone: keyof typeof CONFIRM_TONES;
	// When set, the admin has to give a reason, passed to `onConfirm`.
	reasonLabel?: string;
	// The dialog closes once it resolves; if it throws, the error shows in the dialog.
	onConfirm: (reason: string) => Promise<void>;
};

/** Asks before an action that cannot be undone, and says what it will do. */
export function ConfirmDialog({
	trigger,
	title,
	description,
	confirmLabel,
	tone,
	reasonLabel,
	onConfirm,
}: ConfirmDialogProps) {
	const [open, setOpen] = useState(false);
	const [reason, setReason] = useState("");
	const [reasonError, setReasonError] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);
	const reasonId = useId();

	function changeOpen(next: boolean) {
		if (pending) return;
		setOpen(next);
		if (!next) {
			setReason("");
			setReasonError(null);
			setError(null);
		}
	}

	async function confirm() {
		const given = reason.trim();
		if (reasonLabel && given.length < REASON_MIN) {
			setReasonError(
				`Le motif doit contenir au moins ${REASON_MIN} caractères.`,
			);
			return;
		}
		setError(null);
		setPending(true);
		try {
			await onConfirm(given);
			setPending(false);
			changeOpen(false);
		} catch (failure) {
			setPending(false);
			setError(errorMessage(failure));
		}
	}

	return (
		<AlertDialog.Root open={open} onOpenChange={changeOpen}>
			<AlertDialog.Trigger render={trigger} />
			<AlertDialog.Portal>
				<AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
				{/* `landing` brings the colour tokens into the portal, outside the page's wrapper. */}
				<AlertDialog.Popup className="landing fixed bottom-0 left-0 z-50 w-full rounded-t-[28px] bg-ink p-6 font-display text-cream shadow-2xl outline-none transition-transform data-ending-style:translate-y-4 data-starting-style:translate-y-4 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[min(92vw,30rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px]">
					<AlertDialog.Title className="text-xl font-bold tracking-[-0.02em]">
						{title}
					</AlertDialog.Title>
					<AlertDialog.Description className="mt-2 text-sm leading-snug text-cream/75">
						{description}
					</AlertDialog.Description>

					{reasonLabel && (
						<div className="mt-5 flex flex-col gap-2">
							<label
								htmlFor={reasonId}
								className="text-xs font-semibold tracking-[0.14em] text-cream/70 uppercase"
							>
								{reasonLabel}
							</label>
							<textarea
								id={reasonId}
								value={reason}
								maxLength={REASON_MAX}
								rows={3}
								onChange={(e) => {
									setReason(e.target.value);
									setReasonError(null);
								}}
								aria-invalid={reasonError ? true : undefined}
								aria-describedby={reasonError ? `${reasonId}-error` : undefined}
								className="w-full resize-none rounded-2xl border border-cream/15 bg-white/70 px-4 py-3 text-base outline-none focus-visible:border-lime focus-visible:ring-2 focus-visible:ring-lime/30 aria-invalid:border-tomato"
							/>
							{reasonError && (
								<p
									id={`${reasonId}-error`}
									className="text-sm font-medium text-tomato"
								>
									{reasonError}
								</p>
							)}
						</div>
					)}

					{error && (
						<div className="mt-5">
							<FormAlert>{error}</FormAlert>
						</div>
					)}

					<div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
						<AlertDialog.Close
							disabled={pending}
							className="h-12 rounded-full px-5 text-sm font-semibold text-cream/75 outline-none transition-colors hover:bg-cream/10 hover:text-cream focus-visible:ring-2 focus-visible:ring-lime/50"
						>
							Annuler
						</AlertDialog.Close>
						<button
							type="button"
							onClick={() => void confirm()}
							disabled={pending}
							className={cn(
								"inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-cream/40 disabled:cursor-wait disabled:opacity-70",
								CONFIRM_TONES[tone],
							)}
						>
							{pending && (
								<LoaderCircle
									className="size-4 animate-spin"
									aria-hidden="true"
								/>
							)}
							{confirmLabel}
						</button>
					</div>
				</AlertDialog.Popup>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	);
}
