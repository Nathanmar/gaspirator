import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight } from "lucide-react";

import type { RegistrationRequest } from "@/features/auth/auth-api";
import { formatElapsed } from "@/lib/format";

import type { PlatformStats } from "./admin-loader";
import { Figure, Figures, MockedBadge, panelClass } from "./admin-ui";
import { applicantOf, byOldest, TypeChip } from "./registration-request-ui";

const PRIORITY_COUNT = 5;

const sectionTitleClass = "text-2xl font-extrabold tracking-[-0.03em]";

export function OverviewPage({
	firstname,
	requests,
	total,
	platform,
}: {
	firstname: string;
	requests: RegistrationRequest[];
	total: number;
	platform: PlatformStats;
}) {
	const oldestFirst = [...requests].sort(byOldest);
	const suppliers = requests.filter((request) => request.supplier).length;
	const oldest = oldestFirst[0];

	return (
		<div className="flex flex-col gap-12">
			<header>
				<p className="text-sm font-semibold tracking-[0.12em] text-lime uppercase">
					Back-office
				</p>
				<h1 className="mt-2 text-4xl leading-[0.95] font-extrabold tracking-[-0.04em] md:text-5xl">
					Bonjour {firstname}
				</h1>
				<p className="mt-3 max-w-2xl leading-snug text-cream/70">
					Les inscriptions qui attendent votre décision, puis l'activité de la
					plateforme.
				</p>
			</header>

			<section
				aria-labelledby="overview-registrations"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h2 id="overview-registrations" className={sectionTitleClass}>
						Inscriptions
					</h2>
					<Link
						to="/admin/registration-requests"
						className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
					>
						Toutes les demandes
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>

				<Figures>
					<Figure
						label="Demandes en attente"
						value={total}
						highlight={total > 0}
					/>
					<Figure label="Fournisseurs" value={suppliers} />
					<Figure label="Associations" value={requests.length - suppliers} />
					<Figure
						label="Plus ancienne"
						value={oldest ? formatElapsed(oldest.created_at) : "—"}
					/>
				</Figures>

				<div className={panelClass}>
					<h3 id="overview-priority" className="font-bold">
						À traiter en priorité
					</h3>
					{oldestFirst.length > 0 ? (
						<ul
							aria-labelledby="overview-priority"
							className="mt-3 divide-y divide-cream/10"
						>
							{oldestFirst.slice(0, PRIORITY_COUNT).map((request) => {
								const organization = applicantOf(request);
								return (
									<li key={request.id}>
										<Link
											to="/admin/registration-requests"
											search={{ request: request.id }}
											className="flex items-center gap-3 py-3 transition-colors hover:text-lime"
										>
											<span className="min-w-0 flex-1">
												<span className="block truncate font-semibold">
													{organization.name}
												</span>
												<span className="mt-0.5 block text-sm text-cream/65">
													{organization.address?.city ?? "Ville inconnue"} ·{" "}
													{formatElapsed(request.created_at)}
												</span>
											</span>
											<TypeChip type={organization.type} />
											<ChevronRight
												className="size-4 shrink-0 text-cream/50"
												aria-hidden="true"
											/>
										</Link>
									</li>
								);
							})}
						</ul>
					) : (
						<p className="mt-3 text-cream/70">
							Aucune demande en attente. Tout est à jour.
						</p>
					)}
				</div>
			</section>

			<section
				aria-labelledby="overview-platform"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-wrap items-center gap-3">
					<h2 id="overview-platform" className={sectionTitleClass}>
						Activité de la plateforme
					</h2>
					<MockedBadge />
				</div>
				<Figures>
					<Figure
						label="Organisations actives"
						value={platform.activeOrganizations}
					/>
					<Figure label="À surveiller" value={platform.flaggedOrganizations} />
					<Figure label="Lots disponibles" value={platform.availableLots} />
					<Figure
						label="Réservations à venir"
						value={platform.upcomingReservations}
					/>
				</Figures>
				<p className="text-sm text-cream/65">
					« À surveiller » : organisations suspendues, ou dont le SIRET ou le n°
					RNA a changé et doit être revérifié.
				</p>
			</section>
		</div>
	);
}
