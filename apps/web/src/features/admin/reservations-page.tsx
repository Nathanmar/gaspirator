import { formatDateTime, formatQuantity } from "@/lib/format";

import type { ReservationsSearch } from "./admin-loader";
import {
	CellLabel,
	Chip,
	EmptyResult,
	FilterGroup,
	FilterLink,
	MockedNotice,
	PageHeader,
	tableClass,
	tableFrameClass,
} from "./admin-ui";
import { RESERVATION_STATUSES } from "./back-office-labels";
import type { BackOfficeReservation } from "./back-office-types";

const STATUS_FILTERS = [
	{ status: undefined, label: "Toutes" },
	{ status: "booked", label: "À venir" },
	{ status: "collected", label: "Collectées" },
	{ status: "cancelled", label: "Annulées" },
] as const;

export function ReservationsPage({
	reservations,
	total,
	search,
}: {
	reservations: BackOfficeReservation[];
	total: number;
	search: ReservationsSearch;
}) {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Réservations"
				description="Toutes les réservations des associations. Les codes de collecte ne sont jamais montrés ici."
				mocked
			/>
			<MockedNotice />

			<FilterGroup label="Statut">
				{STATUS_FILTERS.map(({ status, label }) => (
					<FilterLink
						key={label}
						to="/admin/reservations"
						search={{ status }}
						resetScroll={false}
						active={search.status === status}
					>
						{label}
					</FilterLink>
				))}
			</FilterGroup>

			{reservations.length > 0 ? (
				<div className={tableFrameClass}>
					<table className={tableClass}>
						<caption className="sr-only">
							{total} réservation{total > 1 ? "s" : ""}
						</caption>
						<thead>
							<tr>
								<th scope="col">Lot</th>
								<th scope="col">Association</th>
								<th scope="col">Fournisseur</th>
								<th scope="col">Quantité</th>
								<th scope="col">Passage</th>
								<th scope="col">Statut</th>
							</tr>
						</thead>
						<tbody>
							{reservations.map((reservation) => {
								const status = RESERVATION_STATUSES[reservation.status];
								return (
									<tr key={reservation.id}>
										<td className="font-semibold max-lg:justify-start!">
											{reservation.lot.title}
										</td>
										<td>
											<CellLabel>Association</CellLabel>
											{reservation.association.name}
										</td>
										<td>
											<CellLabel>Fournisseur</CellLabel>
											{reservation.lot.supplier.name}
										</td>
										<td>
											<CellLabel>Quantité</CellLabel>
											{formatQuantity(
												reservation.quantity,
												reservation.lot.unit,
											)}
										</td>
										<td>
											<CellLabel>Passage</CellLabel>
											{formatDateTime(reservation.pickup_at)}
										</td>
										<td>
											<CellLabel>Statut</CellLabel>
											<Chip tone={status.tone}>{status.label}</Chip>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			) : (
				<EmptyResult>Aucune réservation avec ce statut.</EmptyResult>
			)}
		</div>
	);
}
