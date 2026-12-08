import type { RegistrationRequest } from "@/features/auth/auth-api";
import { authorizedRequest } from "@/features/auth/authorized-request";
import type { Page } from "@/lib/api-client";

/** `GET /admin/registration-requests`: the pending requests, as many as a page holds. */
export function listPendingRegistrationRequests(): Promise<
	Page<RegistrationRequest>
> {
	return authorizedRequest("/admin/registration-requests?per_page=100", {
		method: "GET",
	});
}

/** Creates the supplier or the association and activates the manager's account, who gets an e-mail. */
export function approveRegistrationRequest(
	id: number,
): Promise<RegistrationRequest> {
	return authorizedRequest(`/admin/registration-requests/${id}/approve`, {
		method: "POST",
	});
}

/** The applicant gets an e-mail. */
export function rejectRegistrationRequest(
	id: number,
): Promise<RegistrationRequest> {
	return authorizedRequest(`/admin/registration-requests/${id}/reject`, {
		method: "POST",
	});
}
