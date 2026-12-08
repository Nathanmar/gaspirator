import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
	Building2,
	CalendarCheck,
	Inbox,
	LayoutDashboard,
	LogOut,
	type LucideIcon,
	Package,
} from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

import { LogoMark } from "@/components/landing/logo-mark";
import { useLogout } from "@/features/auth/use-logout";

import type { AdminAccount } from "./admin-loader";
import { MockedBadge } from "./admin-ui";

type Section = {
	to:
		| "/admin"
		| "/admin/registration-requests"
		| "/admin/organizations"
		| "/admin/lots"
		| "/admin/reservations";
	label: string;
	icon: LucideIcon;
	mocked?: boolean;
};

const SECTIONS: Section[] = [
	{ to: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard },
	{
		to: "/admin/registration-requests",
		label: "Demandes d'inscription",
		icon: Inbox,
	},
	{
		to: "/admin/organizations",
		label: "Organisations",
		icon: Building2,
		mocked: true,
	},
	{ to: "/admin/lots", label: "Lots", icon: Package, mocked: true },
	{
		to: "/admin/reservations",
		label: "Réservations",
		icon: CalendarCheck,
		mocked: true,
	},
];

export function AdminLayout({
	account,
	pendingCount,
	children,
}: {
	account: AdminAccount;
	pendingCount: number;
	children: ReactNode;
}) {
	const logOut = useLogout();
	const navigate = useNavigate();
	const navRef = useRef<HTMLElement>(null);
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	// The most specific section containing the page: "/admin" contains all the others.
	const current = SECTIONS.filter(
		({ to }) => pathname === to || pathname.startsWith(`${to}/`),
	).at(-1)?.to;

	useEffect(() => {
		// On small screens the sections scroll sideways: bring the current one into view.
		const nav = navRef.current;
		const tab = nav?.querySelector<HTMLElement>(`[data-section="${current}"]`);
		if (nav && tab) {
			nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
		}
	}, [current]);

	async function handleLogout() {
		await logOut();
		await navigate({ to: "/" });
	}

	return (
		<div className="landing relative isolate min-h-svh bg-ink font-display text-cream lg:flex">
			<div
				aria-hidden="true"
				className="landing-glow pointer-events-none fixed inset-0 -z-10 opacity-60"
			/>

			<aside className="sticky top-0 z-30 border-b border-cream/10 bg-ink/90 backdrop-blur-md lg:flex lg:h-svh lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0">
				<div className="flex items-center gap-3 px-5 pt-4 pr-32 lg:justify-between lg:px-6 lg:pt-7">
					<Link
						to="/"
						className="inline-flex items-center gap-2.5"
						aria-label="Gaspirator, retour à l'accueil"
					>
						<LogoMark className="h-8 w-auto" />
						<span className="text-lg font-bold tracking-[-0.03em]">
							gaspirator
						</span>
					</Link>
					<span className="rounded-md bg-cream px-2 py-1 text-[0.65rem] font-bold tracking-[0.14em] text-ink uppercase">
						Back-office
					</span>
				</div>

				<nav
					ref={navRef}
					aria-label="Back-office"
					className="relative mt-3 flex gap-1 overflow-x-auto px-4 pb-3 [scrollbar-width:none] lg:mt-8 lg:flex-col lg:overflow-visible lg:px-3 [&::-webkit-scrollbar]:hidden"
				>
					{SECTIONS.map(({ to, label, icon: Icon, mocked }) => (
						<Link
							key={to}
							to={to}
							data-section={to}
							activeOptions={{ exact: to === "/admin", includeSearch: false }}
							activeProps={{ className: "bg-cream text-ink" }}
							inactiveProps={{
								className: "text-cream/75 hover:bg-cream/10 hover:text-cream",
							}}
							className="group flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors lg:h-11"
						>
							<Icon className="size-4 shrink-0" aria-hidden="true" />
							{label}
							{to === "/admin/registration-requests" && pendingCount > 0 && (
								<span className="ml-auto rounded-full bg-lime px-2 text-xs leading-5 text-ink tabular-nums">
									{pendingCount}
									<span className="sr-only"> en attente</span>
								</span>
							)}
							{mocked && <MockedBadge className="ml-auto" />}
						</Link>
					))}
				</nav>

				{/* Top right corner on small screens, bottom of the sidebar on large ones. */}
				<div className="absolute top-3 right-4 flex items-center gap-2 lg:static lg:mt-auto lg:gap-3 lg:border-t lg:border-cream/10 lg:p-5">
					<span
						aria-hidden="true"
						className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-sm font-bold text-ink lg:size-10"
					>
						{account.firstname.charAt(0)}
						{account.lastname.charAt(0)}
					</span>
					<div className="min-w-0 max-lg:sr-only lg:flex-1">
						<p className="truncate text-sm font-semibold">
							{account.firstname} {account.lastname}
						</p>
						<p className="truncate text-xs text-cream/60">{account.email}</p>
					</div>
					<button
						type="button"
						onClick={() => void handleLogout()}
						title="Se déconnecter"
						className="grid size-9 shrink-0 place-items-center rounded-lg text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
					>
						<LogOut className="size-4" aria-hidden="true" />
						<span className="sr-only">Se déconnecter</span>
					</button>
				</div>
			</aside>

			<main className="min-w-0 flex-1 px-5 pt-6 pb-16 md:px-10 lg:pt-10">
				<div className="mx-auto max-w-6xl">{children}</div>
			</main>

			<div aria-hidden="true" className="grain" />
		</div>
	);
}
