import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import type { RegistrationRequest } from "@/features/auth/auth-api";
import { loginSearch } from "@/features/auth/auth-guard";
import { SessionExpiredError } from "@/features/auth/authorized-request";
import { ApiError } from "@/lib/api-client";
import {
	formatAddress,
	formatDateTime,
	formatElapsed,
	formatLegalId,
} from "@/lib/format";
import { matchesSearch } from "@/lib/search";
import { cn } from "@/lib/utils";

import {
	approveRegistrationRequest,
	rejectRegistrationRequest,
} from "./admin-api";
import type { RequestsSearch } from "./admin-loader";
import {
	EmptyResult,
	externalLinkClass,
	FilterGroup,
	FilterLink,
	labelClass,
	PageHeader,
	panelClass,
	SearchBox,
} from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import {
	applicantOf,
	byOldest,
	mapUrl,
	ORGANIZATION_TYPE_LABELS,
	organizationKind,
	registryUrl,
	TypeChip,
} from "./registration-request-ui";

const PATH = "/admin/registration-requests";

function searchFields(request: RegistrationRequest): string[] {
	const applicant = applicantOf(request);
	const { firstname, lastname, email } = request.account;
	return [
		applicant.name,
		applicant.legal_id,
		applicant.address ? formatAddress(applicant.address) : "",
		firstname,
		lastname,
		email,
	];
}

type RegistrationRequestsPageProps = {
	requests: RegistrationRequest[];
	total: number;
	search: RequestsSearch;
};

/** The queue of registration requests, with the selected one next to it on large screens. */
export function RegistrationRequestsPage({
	requests,
	total,
	search,
}: RegistrationRequestsPageProps) {
	const navigate = useNavigate();
	// Typed here, sent to the address as it changes: the list follows the address.
	const [query, setQuery] = useState(search.q ?? "");

	const found = search.q?.trim()
		? requests.filter((request) =>
				matchesSearch(searchFields(request), search.q ?? ""),
			)
		: requests;
	const counts = {
		supplier: found.filter((request) => request.supplier).length,
		association: found.filter((request) => request.association).length,
	};
	const visible = found
		.filter(
			(request) => !search.type || applicantOf(request).type === search.type,
		)
		.sort((a, b) => (search.sort === "newest" ? -1 : 1) * byOldest(a, b));

	const selected = requests.find((request) => request.id === search.request);
	const position = selected ? visible.indexOf(selected) : -1;
	// Once a request is handled, the next one opens: the admin works through the queue.
	const next = visible[position + 1] ?? visible[position - 1];

	function changeQuery(value: string) {
		setQuery(value);
		void navigate({
			to: PATH,
			search: { ...search, q: value.trim() ? value : undefined },
			replace: true,
			resetScroll: false,
		});
	}

	const isOpen = search.request !== undefined;

	return (
		<div className="flex flex-col gap-8">
			<div className={cn(isOpen && "max-lg:hidden")}>
				<PageHeader
					title="Demandes d'inscription"
					description={`${total} en attente. Vérifiez chaque organisation avant de l'accepter : son compte est alors activé et son responsable prévenu par e-mail.`}
				/>
			</div>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
				<div
					className={cn(
						"flex min-w-0 flex-col gap-4",
						isOpen && "max-lg:hidden",
					)}
				>
					<SearchBox
						label="Rechercher"
						placeholder="Nom, e-mail, SIRET, n° RNA, ville…"
						value={query}
						onChange={changeQuery}
					/>
					<FilterGroup label="Type de demande">
						<FilterLink
							to={PATH}
							search={{ ...search, type: undefined }}
							resetScroll={false}
							active={!search.type}
							count={found.length}
						>
							Toutes
						</FilterLink>
						<FilterLink
							to={PATH}
							search={{ ...search, type: "supplier" }}
							resetScroll={false}
							active={search.type === "supplier"}
							count={counts.supplier}
						>
							Fournisseurs
						</FilterLink>
						<FilterLink
							to={PATH}
							search={{ ...search, type: "association" }}
							resetScroll={false}
							active={search.type === "association"}
							count={counts.association}
						>
							Associations
						</FilterLink>
					</FilterGroup>
					<FilterGroup label="Ordre">
						<FilterLink
							to={PATH}
							search={{ ...search, sort: undefined }}
							resetScroll={false}
							active={search.sort !== "newest"}
						>
							Plus anciennes d'abord
						</FilterLink>
						<FilterLink
							to={PATH}
							search={{ ...search, sort: "newest" }}
							resetScroll={false}
							active={search.sort === "newest"}
						>
							Plus récentes d'abord
						</FilterLink>
					</FilterGroup>

					{visible.length > 0 ? (
						<ul
							aria-label="Demandes en attente"
							className="flex flex-col gap-2"
						>
							{visible.map((request) => (
								<RequestItem
									key={request.id}
									request={request}
									search={search}
									selected={request === selected}
								/>
							))}
						</ul>
					) : (
						<EmptyResult>
							{requests.length > 0
								? "Aucune demande ne correspond à votre recherche."
								: "Aucune demande en attente."}
						</EmptyResult>
					)}
				</div>

				<div className="min-w-0 lg:sticky lg:top-10">
					{selected ? (
						<RequestDetail
							key={selected.id}
							request={selected}
							search={search}
							nextId={next?.id}
						/>
					) : isOpen ? (
						<div className={cn(panelClass, "flex flex-col items-start gap-3")}>
							<p>Cette demande n'est plus en attente.</p>
							<BackToList search={search} />
						</div>
					) : (
						visible.length > 0 && (
							<p
								className={cn(
									panelClass,
									"text-center text-cream/65 max-lg:hidden",
								)}
							>
								Sélectionnez une demande pour voir le détail.
							</p>
						)
					)}
				</div>
			</div>
		</div>
	);
}

function RequestItem({
	request,
	search,
	selected,
}: {
	request: RegistrationRequest;
	search: RequestsSearch;
	selected: boolean;
}) {
	const applicant = applicantOf(request);
	const { firstname, lastname } = request.account;

	return (
		<li>
			<Link
				to={PATH}
				search={{ ...search, request: request.id }}
				resetScroll={false}
				aria-current={selected ? "true" : undefined}
				className={cn(
					"block rounded-[20px] border p-4 transition-colors",
					selected
						? "border-lime bg-lime/10"
						: "border-cream/10 bg-white/70 hover:border-cream/30",
				)}
			>
				<span className="flex items-start justify-between gap-3">
					<span className="leading-snug font-semibold wrap-anywhere">
						{applicant.name}
					</span>
					<TypeChip type={applicant.type} />
				</span>
				<span className="mt-1 block text-sm text-cream/70">
					{applicant.address?.city ?? "Ville inconnue"} ·{" "}
					{formatLegalId(applicant.legal_id)}
				</span>
				<span className="mt-2 flex justify-between gap-3 text-sm text-cream/60">
					<span className="truncate">
						{firstname} {lastname}
					</span>
					<span className="shrink-0">{formatElapsed(request.created_at)}</span>
				</span>
			</Link>
		</li>
	);
}

function BackToList({ search }: { search: RequestsSearch }) {
	return (
		<Link
			to={PATH}
			search={{ ...search, request: undefined }}
			className="-ml-1 inline-flex h-11 items-center gap-2 px-1 text-sm font-semibold text-cream/70 transition-colors hover:text-cream"
		>
			<ArrowLeft className="size-4" aria-hidden="true" />
			Toutes les demandes
		</Link>
	);
}

function DetailItem({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<div>
			<dt className={labelClass}>{label}</dt>
			<dd className="mt-1.5 flex flex-col items-start gap-1">{children}</dd>
		</div>
	);
}

function RequestDetail({
	request,
	search,
	nextId,
}: {
	request: RegistrationRequest;
	search: RequestsSearch;
	nextId: number | undefined;
}) {
	const navigate = useNavigate();
	const router = useRouter();
	const applicant = applicantOf(request);
	const { firstname, lastname, email } = request.account;
	const titleId = `request-${request.id}-title`;

	async function decide(decision: "approve" | "reject") {
		try {
			await (decision === "approve"
				? approveRegistrationRequest
				: rejectRegistrationRequest)(request.id);
		} catch (failure) {
			if (failure instanceof SessionExpiredError) {
				toast.info(failure.message, { id: "session-expired" });
				await navigate({ to: "/login", search: loginSearch("admin") });
				return;
			}
			// Handled by another admin in the meantime: say so and refresh the queue.
			if (
				failure instanceof ApiError &&
				(failure.status === 404 || failure.status === 409)
			) {
				toast.info(failure.message);
				await router.invalidate();
				return;
			}
			throw failure;
		}
		toast.success(
			`Demande ${decision === "approve" ? "acceptée" : "refusée"} : ${applicant.name}. Un e-mail a été envoyé à ${email}.`,
		);
		await navigate({
			to: PATH,
			search: { ...search, request: nextId },
			resetScroll: false,
		});
		await router.invalidate();
	}

	return (
		<section
			aria-labelledby={titleId}
			className={cn(panelClass, "flex flex-col gap-6")}
		>
			<div className="lg:hidden">
				<BackToList search={search} />
			</div>

			<div>
				<p className="text-sm font-semibold text-cream/70">
					{organizationKind(applicant.type, applicant.supplier_type)}
				</p>
				<h2
					id={titleId}
					className="mt-1 text-2xl leading-tight font-extrabold tracking-[-0.03em] wrap-anywhere md:text-3xl"
				>
					{applicant.name}
				</h2>
				<p className="mt-2 text-sm text-cream/65">
					Demande reçue le {formatDateTime(request.created_at)} (
					{formatElapsed(request.created_at)})
				</p>
			</div>

			<dl className="grid gap-5 sm:grid-cols-2">
				<DetailItem label={applicant.type === "supplier" ? "SIRET" : "N° RNA"}>
					<p className="font-semibold tabular-nums">
						{formatLegalId(applicant.legal_id)}
					</p>
					<a
						href={registryUrl(applicant.legal_id)}
						target="_blank"
						rel="noopener noreferrer"
						className={externalLinkClass}
					>
						Vérifier sur l'Annuaire des entreprises
						<ArrowUpRight className="size-3.5" aria-hidden="true" />
					</a>
				</DetailItem>
				<DetailItem label="Adresse">
					{applicant.address ? (
						<>
							<p>{formatAddress(applicant.address)}</p>
							<a
								href={mapUrl(applicant.address)}
								target="_blank"
								rel="noopener noreferrer"
								className={externalLinkClass}
							>
								Voir sur la carte
								<ArrowUpRight className="size-3.5" aria-hidden="true" />
							</a>
						</>
					) : (
						<p className="text-cream/65">Non renseignée</p>
					)}
				</DetailItem>
				<DetailItem label="Responsable du compte">
					<p className="font-semibold">
						{firstname} {lastname}
					</p>
					<a href={`mailto:${email}`} className={externalLinkClass}>
						{email}
					</a>
				</DetailItem>
				<DetailItem label="Téléphone">
					<a
						href={`tel:${applicant.contact_phone.replace(/[^\d+]/g, "")}`}
						className={externalLinkClass}
					>
						{applicant.contact_phone}
					</a>
				</DetailItem>
			</dl>

			<div className="flex flex-col gap-2 border-t border-cream/10 pt-5 sm:flex-row">
				<ConfirmDialog
					trigger={
						<button
							type="button"
							className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-6 text-sm font-semibold text-ink sm:flex-1"
						>
							<Check className="size-4" aria-hidden="true" />
							Accepter
						</button>
					}
					title="Accepter cette demande ?"
					description={
						<>
							{ORGANIZATION_TYPE_LABELS[applicant.type]} « {applicant.name} »
							est créé et {firstname} {lastname} peut se connecter. Un e-mail
							est envoyé à <strong>{email}</strong>.
						</>
					}
					confirmLabel="Oui, accepter"
					tone="lime"
					onConfirm={() => decide("approve")}
				/>
				<ConfirmDialog
					trigger={
						<button
							type="button"
							className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-tomato/60 px-6 text-sm font-semibold text-tomato transition-colors hover:bg-tomato/10 sm:flex-1"
						>
							<X className="size-4" aria-hidden="true" />
							Refuser
						</button>
					}
					title="Refuser cette demande ?"
					description={
						<>
							{firstname} {lastname} est prévenu(e) par e-mail à{" "}
							<strong>{email}</strong>. La demande ne pourra plus être acceptée.
						</>
					}
					confirmLabel="Oui, refuser"
					tone="tomato"
					onConfirm={() => decide("reject")}
				/>
			</div>
		</section>
	);
}
