import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { formatDateTime, formatLegalId } from "@/lib/format";

import type { OrganizationsSearch } from "./admin-loader";
import {
	CellLabel,
	Chip,
	EmptyResult,
	FilterGroup,
	FilterLink,
	MockedNotice,
	PageHeader,
	SearchBox,
	tableClass,
	tableFrameClass,
} from "./admin-ui";
import { ORGANIZATION_STATUSES } from "./back-office-labels";
import type { Organization } from "./back-office-types";
import { organizationKind } from "./registration-request-ui";

const PATH = "/admin/organizations";

const STATUS_FILTERS = [
	{ status: undefined, label: "Tous les statuts" },
	{ status: "active", label: "Actives" },
	{ status: "pending_review", label: "À revérifier" },
	{ status: "suspended", label: "Suspendues" },
] as const;

const TYPE_FILTERS = [
	{ type: undefined, label: "Toutes" },
	{ type: "supplier", label: "Fournisseurs" },
	{ type: "association", label: "Associations" },
] as const;

export function OrganizationsPage({
	organizations,
	total,
	search,
}: {
	organizations: Organization[];
	total: number;
	search: OrganizationsSearch;
}) {
	const navigate = useNavigate();
	const [query, setQuery] = useState(search.q ?? "");

	function changeQuery(value: string) {
		setQuery(value);
		void navigate({
			to: PATH,
			search: { ...search, q: value.trim() ? value : undefined },
			replace: true,
			resetScroll: false,
		});
	}

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Organisations"
				description="Les fournisseurs et les associations inscrits. Suspendez une organisation qui ne respecte pas les règles de la plateforme."
				mocked
			/>
			<MockedNotice />

			<div className="flex flex-col gap-3">
				<SearchBox
					label="Rechercher une organisation"
					placeholder="Nom, SIRET, n° RNA, code postal…"
					value={query}
					onChange={changeQuery}
				/>
				<FilterGroup label="Type d'organisation">
					{TYPE_FILTERS.map(({ type, label }) => (
						<FilterLink
							key={label}
							to={PATH}
							search={{ ...search, type }}
							resetScroll={false}
							active={search.type === type}
						>
							{label}
						</FilterLink>
					))}
				</FilterGroup>
				<FilterGroup label="Statut">
					{STATUS_FILTERS.map(({ status, label }) => (
						<FilterLink
							key={label}
							to={PATH}
							search={{ ...search, status }}
							resetScroll={false}
							active={search.status === status}
						>
							{label}
						</FilterLink>
					))}
				</FilterGroup>
			</div>

			{organizations.length > 0 ? (
				<div className={tableFrameClass}>
					<table className={tableClass}>
						<caption className="sr-only">
							{total} organisation{total > 1 ? "s" : ""}
						</caption>
						<thead>
							<tr>
								<th scope="col">Organisation</th>
								<th scope="col">Type</th>
								<th scope="col">SIRET ou n° RNA</th>
								<th scope="col">Statut</th>
								<th scope="col">Inscription</th>
							</tr>
						</thead>
						<tbody>
							{organizations.map((organization) => {
								const status = ORGANIZATION_STATUSES[organization.status];
								return (
									<tr key={organization.id}>
										<td className="max-lg:justify-start!">
											<span>
												<Link
													to="/admin/organizations/$organizationId"
													params={{ organizationId: organization.id }}
													className="font-semibold underline-offset-4 hover:underline"
												>
													{organization.name}
												</Link>
												<span className="block text-xs text-cream/60">
													{organization.address.postal_code}{" "}
													{organization.address.city}
												</span>
											</span>
										</td>
										<td>
											<CellLabel>Type</CellLabel>
											{organizationKind(
												organization.type,
												organization.supplier_type,
											)}
										</td>
										<td className="tabular-nums">
											<CellLabel>SIRET ou n° RNA</CellLabel>
											{formatLegalId(organization.legal_id)}
										</td>
										<td>
											<CellLabel>Statut</CellLabel>
											<Chip tone={status.tone}>{status.label}</Chip>
										</td>
										<td className="text-cream/70">
											<CellLabel>Inscription</CellLabel>
											{formatDateTime(organization.created_at)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			) : (
				<EmptyResult>
					Aucune organisation ne correspond à ces filtres.
				</EmptyResult>
			)}
		</div>
	);
}
