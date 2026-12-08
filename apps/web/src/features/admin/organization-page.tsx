import { useRouter } from "@tanstack/react-router";
import { ArrowUpRight, Ban, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { BackLink } from "@/features/space/space-ui";
import { ApiError } from "@/lib/api-client";
import { formatAddress, formatDateTime, formatLegalId } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
	Chip,
	externalLinkClass,
	labelClass,
	MockedBadge,
	MockedNotice,
	panelClass,
} from "./admin-ui";
import { backOffice } from "./back-office";
import { ORGANIZATION_STATUSES } from "./back-office-labels";
import type { OrganizationDetail } from "./back-office-types";
import { ConfirmDialog } from "./confirm-dialog";
import {
	mapUrl,
	organizationKind,
	registryUrl,
	TypeChip,
} from "./registration-request-ui";

const MEMBER_ROLES = { manager: "Responsable", member: "Membre" };

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div>
			<dt className={labelClass}>{label}</dt>
			<dd className="mt-1.5 flex flex-col items-start gap-1">{children}</dd>
		</div>
	);
}

export function OrganizationPage({
	organization,
}: {
	organization: OrganizationDetail;
}) {
	const router = useRouter();
	const status = ORGANIZATION_STATUSES[organization.status];

	// MOCKED: changes only the data kept in memory for this session.
	async function run(action: () => Promise<unknown>, done: string) {
		try {
			await action();
		} catch (failure) {
			if (failure instanceof ApiError && failure.status === 409) {
				toast.info(failure.message);
				await router.invalidate();
				return;
			}
			throw failure;
		}
		toast.success(`${done} : ${organization.name} (MOCKED).`);
		await router.invalidate();
	}

	return (
		<div className="flex max-w-4xl flex-col gap-6">
			<BackLink to="/admin/organizations">Organisations</BackLink>
			<MockedNotice />

			<header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<div className="flex flex-wrap items-center gap-2">
						<TypeChip type={organization.type} />
						<Chip tone={status.tone}>{status.label}</Chip>
						<MockedBadge />
					</div>
					<h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-[-0.03em] wrap-anywhere md:text-4xl">
						{organization.name}
					</h1>
					<p className="mt-2 text-sm text-cream/65">
						{organizationKind(organization.type, organization.supplier_type)} ·
						inscrite le {formatDateTime(organization.created_at)}
					</p>
				</div>

				{organization.status === "active" ? (
					<ConfirmDialog
						trigger={
							<button
								type="button"
								className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-tomato/60 px-6 text-sm font-semibold text-tomato transition-colors hover:bg-tomato/10"
							>
								<Ban className="size-4" aria-hidden="true" />
								Suspendre
							</button>
						}
						title="Suspendre cette organisation ?"
						description="Ses membres ne pourront plus se connecter, ses réservations en cours seront annulées et ses lots disponibles retirés. Le motif est enregistré."
						reasonLabel="Motif"
						confirmLabel="Oui, suspendre"
						tone="tomato"
						onConfirm={(reason) =>
							run(
								() => backOffice.suspendOrganization(organization.id, reason),
								"Organisation suspendue",
							)
						}
					/>
				) : (
					<ConfirmDialog
						trigger={
							<button
								type="button"
								className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-lime px-6 text-sm font-semibold text-ink"
							>
								<RotateCcw className="size-4" aria-hidden="true" />
								Réactiver
							</button>
						}
						title="Réactiver cette organisation ?"
						description={
							organization.status === "pending_review"
								? "Son nouveau SIRET ou n° RNA est validé : elle peut de nouveau publier ou réserver des lots."
								: "Ses membres pourront de nouveau se connecter, publier ou réserver des lots."
						}
						confirmLabel="Oui, réactiver"
						tone="lime"
						onConfirm={() =>
							run(
								() => backOffice.reactivateOrganization(organization.id),
								"Organisation réactivée",
							)
						}
					/>
				)}
			</header>

			{organization.status === "suspended" &&
				organization.suspension_reason && (
					<div className="rounded-2xl border border-tomato/30 bg-tomato/10 px-4 py-3">
						<p className={cn(labelClass, "text-tomato")}>
							Motif de la suspension
						</p>
						<p className="mt-1">{organization.suspension_reason}</p>
					</div>
				)}
			{organization.status === "pending_review" && (
				<p className="rounded-2xl border border-tomato/30 bg-tomato/10 px-4 py-3">
					Son SIRET ou n° RNA a changé : vérifiez-le, puis réactivez
					l'organisation. D'ici là, elle ne peut ni publier ni réserver.
				</p>
			)}

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
				<section aria-labelledby="organization-info" className={panelClass}>
					<h2 id="organization-info" className="font-bold">
						Informations
					</h2>
					<dl className="mt-4 grid gap-5 sm:grid-cols-2">
						<InfoItem
							label={organization.type === "supplier" ? "SIRET" : "N° RNA"}
						>
							<p className="font-semibold tabular-nums">
								{formatLegalId(organization.legal_id)}
							</p>
							<a
								href={registryUrl(organization.legal_id)}
								target="_blank"
								rel="noopener noreferrer"
								className={externalLinkClass}
							>
								Vérifier sur l'Annuaire des entreprises
								<ArrowUpRight className="size-3.5" aria-hidden="true" />
							</a>
						</InfoItem>
						<InfoItem label="Adresse">
							<p>{formatAddress(organization.address)}</p>
							<a
								href={mapUrl(organization.address)}
								target="_blank"
								rel="noopener noreferrer"
								className={externalLinkClass}
							>
								Voir sur la carte
								<ArrowUpRight className="size-3.5" aria-hidden="true" />
							</a>
						</InfoItem>
						<InfoItem label="Téléphone">
							<a
								href={`tel:${organization.contact_phone.replace(/[^\d+]/g, "")}`}
								className={externalLinkClass}
							>
								{organization.contact_phone}
							</a>
						</InfoItem>
						<InfoItem label="Horaires de passage">
							<p className={cn(!organization.opening_hours && "text-cream/65")}>
								{organization.opening_hours ?? "Non renseignés"}
							</p>
						</InfoItem>
					</dl>
				</section>

				<section aria-labelledby="organization-members" className={panelClass}>
					<h2 id="organization-members" className="font-bold">
						Membres
					</h2>
					<ul
						aria-labelledby="organization-members"
						className="mt-3 divide-y divide-cream/10"
					>
						{organization.members.map((member) => (
							<li key={member.id} className="py-3">
								<p className="flex items-center justify-between gap-3">
									<span className="font-semibold">
										{member.firstname} {member.lastname}
									</span>
									<Chip tone={member.role === "manager" ? "dark" : "outline"}>
										{MEMBER_ROLES[member.role]}
									</Chip>
								</p>
								<a
									href={`mailto:${member.email}`}
									className="mt-1 block truncate text-sm text-cream/70 underline-offset-4 hover:underline"
								>
									{member.email}
								</a>
								<p className="mt-0.5 text-xs text-cream/55">
									Membre depuis le {formatDateTime(member.joined_at)}
								</p>
							</li>
						))}
					</ul>
				</section>
			</div>
		</div>
	);
}
