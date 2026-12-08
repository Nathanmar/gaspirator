import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { ApiError } from "@/lib/api-client";
import { formatDate, formatPickupWindow, formatQuantity } from "@/lib/format";

import type { LotsSearch } from "./admin-loader";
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
import { backOffice } from "./back-office";
import { LOT_STATUSES } from "./back-office-labels";
import type { BackOfficeLot } from "./back-office-types";
import { ConfirmDialog } from "./confirm-dialog";

const STATUS_FILTERS = [
	{ status: undefined, label: "Tous" },
	{ status: "available", label: "Disponibles" },
	{ status: "reserved", label: "Réservés" },
	{ status: "collected", label: "Collectés" },
	{ status: "expired", label: "Expirés" },
	{ status: "withdrawn", label: "Retirés" },
] as const;

export function LotsPage({
	lots,
	total,
	search,
}: {
	lots: BackOfficeLot[];
	total: number;
	search: LotsSearch;
}) {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Lots"
				description="Tous les lots publiés sur la plateforme. Retirez un lot non conforme : ses réservations à venir sont annulées."
				mocked
			/>
			<MockedNotice />

			<FilterGroup label="Statut">
				{STATUS_FILTERS.map(({ status, label }) => (
					<FilterLink
						key={label}
						to="/admin/lots"
						search={{ status }}
						resetScroll={false}
						active={search.status === status}
					>
						{label}
					</FilterLink>
				))}
			</FilterGroup>

			{lots.length > 0 ? (
				<div className={tableFrameClass}>
					<table className={tableClass}>
						<caption className="sr-only">
							{total} lot{total > 1 ? "s" : ""}
						</caption>
						<thead>
							<tr>
								<th scope="col">Lot</th>
								<th scope="col">Statut</th>
								<th scope="col">Quantité</th>
								<th scope="col">Collecte</th>
								<th scope="col">DLC</th>
								<th scope="col">
									<span className="sr-only">Action</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{lots.map((lot) => (
								<LotRow key={lot.id} lot={lot} />
							))}
						</tbody>
					</table>
				</div>
			) : (
				<EmptyResult>Aucun lot avec ce statut.</EmptyResult>
			)}
		</div>
	);
}

function LotRow({ lot }: { lot: BackOfficeLot }) {
	const router = useRouter();
	const status = LOT_STATUSES[lot.status];
	const partlyBooked =
		lot.status === "available" && lot.remaining_quantity < lot.quantity;
	const canWithdraw = lot.status === "available" || lot.status === "reserved";

	// MOCKED: changes only the data kept in memory for this session.
	async function withdraw(reason: string) {
		try {
			await backOffice.withdrawLot(lot.id, reason);
		} catch (failure) {
			if (failure instanceof ApiError && failure.status === 409) {
				toast.info(failure.message);
				await router.invalidate();
				return;
			}
			throw failure;
		}
		toast.success(`Lot retiré : ${lot.title} (MOCKED).`);
		await router.invalidate();
	}

	return (
		<tr>
			<td className="max-lg:justify-start!">
				<span>
					<span className="block font-semibold">{lot.title}</span>
					<span className="block text-xs text-cream/60">
						{lot.supplier.name}
					</span>
				</span>
			</td>
			<td>
				<CellLabel>Statut</CellLabel>
				<Chip tone={status.tone}>{status.label}</Chip>
			</td>
			<td>
				<CellLabel>Quantité</CellLabel>
				<span>
					{formatQuantity(lot.quantity, lot.unit)}
					{partlyBooked &&
						` · reste ${formatQuantity(lot.remaining_quantity, lot.unit)}`}
				</span>
			</td>
			<td>
				<CellLabel>Collecte</CellLabel>
				<span className="text-right lg:text-left">
					{formatPickupWindow(lot.pickup_start, lot.pickup_end)}
				</span>
			</td>
			<td>
				<CellLabel>DLC</CellLabel>
				{formatDate(lot.use_by_date)}
			</td>
			<td className="max-lg:justify-end! lg:text-right">
				{canWithdraw && (
					<ConfirmDialog
						trigger={
							<button
								type="button"
								aria-label={`Retirer le lot ${lot.title}`}
								className="h-9 rounded-full border border-tomato/60 px-4 text-sm font-semibold text-tomato transition-colors hover:bg-tomato/10"
							>
								Retirer
							</button>
						}
						title="Retirer ce lot ?"
						description={`« ${lot.title} » de ${lot.supplier.name} ne sera plus proposé, et ses réservations à venir seront annulées.`}
						reasonLabel="Motif"
						confirmLabel="Oui, retirer"
						tone="tomato"
						onConfirm={withdraw}
					/>
				)}
			</td>
		</tr>
	);
}
