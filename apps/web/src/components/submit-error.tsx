import type { ReactNode } from "react";

import { ApiError, errorMessage } from "@/lib/api-client";

/**
 * Error shown under a form whose request failed. A 422 lists the fields the API refused, named as
 * in the form; any other failure gets one message (see `errorMessage`).
 */
export function submitErrorContent(
	failure: unknown,
	{
		fieldLabel,
		messagesByStatus = {},
	}: {
		fieldLabel: (field: string) => string;
		messagesByStatus?: Partial<Record<number, string>>;
	},
): ReactNode {
	if (
		failure instanceof ApiError &&
		failure.status === 422 &&
		failure.details.length > 0
	) {
		return (
			<>
				{/* Non-breaking spaces before the colons, as French typography wants. */}
				Certaines informations ont été refusées&nbsp;:
				<ul className="mt-1 list-disc pl-5">
					{failure.details.map((detail) => (
						<li key={`${detail.field}-${detail.message}`}>
							{fieldLabel(detail.field)}&nbsp;: {detail.message}
						</li>
					))}
				</ul>
			</>
		);
	}
	return errorMessage(failure, messagesByStatus);
}
