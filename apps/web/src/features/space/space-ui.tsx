import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft, Phone } from "lucide-react";
import type { ReactNode } from "react";

export const sectionTitleClass =
	"text-xl font-bold tracking-[-0.02em] md:text-2xl";

export const eyebrowClass =
	"text-sm font-semibold tracking-[0.12em] text-lime uppercase";

export const pageTitleClass =
	"mt-1 text-3xl leading-tight font-bold tracking-[-0.03em] wrap-anywhere md:text-4xl";

/** Card of a list in a space: one radius, a hairline and a plain raised surface. */
export const cardClass = "rounded-2xl border border-cream/10 bg-white/70";

/**
 * Page split in two on large screens: `splitClass` on the page, `splitMainClass` on the main column
 * and `sidePanelClass` on the side panel. The panel cancels the padding of SpaceLayout's <main> so
 * it fills the right side from the header to the bottom edge, leaving no empty band around it.
 */
export const splitClass =
	"grid gap-10 lg:flex-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-0";
export const splitMainClass = "min-w-0 lg:pr-12 xl:pr-16";
export const sidePanelClass =
	"border-t border-cream/10 pt-10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12 xl:pl-16";

export const labelClass =
	"text-xs font-semibold tracking-[0.14em] text-cream/70 uppercase";

export const pillLinkClass =
	"inline-flex h-11 items-center gap-2 rounded-full border border-cream/15 px-4 text-sm font-semibold transition-colors hover:bg-cream/10";

export function EmptyState({
	title,
	children,
}: {
	title: string;
	children?: ReactNode;
}) {
	return (
		<div className="border-b border-cream/10 py-8 text-center">
			<p className="font-semibold">{title}</p>
			{children && (
				<div className="mt-2 text-sm text-cream/70 [&_a]:font-semibold [&_a]:text-cream [&_a]:underline [&_a]:underline-offset-4">
					{children}
				</div>
			)}
		</div>
	);
}

export function BackLink({
	to,
	children,
}: {
	to: LinkProps["to"];
	children: ReactNode;
}) {
	return (
		<Link
			to={to}
			viewTransition
			className="-ml-1 inline-flex h-11 items-center gap-2 px-1 text-sm font-semibold text-cream/70 transition-colors hover:text-cream"
		>
			<ArrowLeft className="size-4" aria-hidden="true" />
			{children}
		</Link>
	);
}

export function PhoneLink({ phone }: { phone: string }) {
	return (
		<a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={pillLinkClass}>
			<Phone className="size-4" aria-hidden="true" />
			{phone}
		</a>
	);
}
