import { createLink } from "@tanstack/react-router";
import { Search } from "lucide-react";
import {
	type AnchorHTMLAttributes,
	forwardRef,
	type ReactNode,
	useId,
} from "react";

import { cn } from "@/lib/utils";

export const panelClass =
	"rounded-[24px] border border-cream/10 bg-white/70 p-5 sm:p-6";

export const labelClass =
	"text-xs font-semibold tracking-[0.12em] text-cream/60 uppercase";

export const externalLinkClass =
	"inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4 hover:text-lime";

/** Marks what shows mocked data: the API does not serve those back-office routes yet. */
export function MockedBadge({ className }: { className?: string }) {
	return (
		<span
			title="Données simulées : l'API ne sert pas encore cette partie."
			className={cn(
				"inline-flex shrink-0 items-center rounded-md border border-dashed border-tomato/70 bg-tomato/10 px-1.5 py-0.5 text-[0.65rem] leading-none font-bold tracking-[0.12em] text-tomato",
				className,
			)}
		>
			MOCKED
		</span>
	);
}

export function MockedNotice() {
	return (
		<p
			role="note"
			className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-dashed border-tomato/50 bg-tomato/5 px-4 py-3 text-sm leading-snug"
		>
			<MockedBadge />
			<span>
				Données simulées&nbsp;: l'API ne sert pas encore ces routes du contrat
				complet (US-08). Vos actions sont perdues au rechargement de la page.
			</span>
		</p>
	);
}

export function PageHeader({
	title,
	description,
	mocked = false,
}: {
	title: string;
	description: string;
	mocked?: boolean;
}) {
	return (
		<header>
			<div className="flex flex-wrap items-center gap-3">
				<h1 className="text-3xl font-extrabold tracking-[-0.03em] md:text-4xl">
					{title}
				</h1>
				{mocked && <MockedBadge />}
			</div>
			<p className="mt-2 max-w-2xl leading-snug text-cream/70">{description}</p>
		</header>
	);
}

type FilterAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
	active: boolean;
	count?: number;
};

// The active option comes from the page's search params, not from TanStack's own matching: an
// option without a filter would otherwise also look active, as its search is part of any other.
const FilterAnchor = forwardRef<HTMLAnchorElement, FilterAnchorProps>(
	function FilterAnchor({ active, count, className, children, ...props }, ref) {
		return (
			<a
				ref={ref}
				{...props}
				aria-current={active ? "page" : undefined}
				className={cn(
					"inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
					active
						? "border-cream bg-cream text-ink"
						: "border-cream/15 hover:bg-cream/10",
					className,
				)}
			>
				{children}
				{count !== undefined && (
					<>
						{" "}
						<span
							className={cn(
								"rounded-full px-1.5 text-xs tabular-nums",
								active ? "bg-ink/20" : "bg-cream/10",
							)}
						>
							{count}
						</span>
					</>
				)}
			</a>
		);
	},
);

/** A filter option: a link to the same page with other search params. */
export const FilterLink = createLink(FilterAnchor);

export function FilterGroup({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<nav aria-label={label} className="flex flex-wrap gap-1.5">
			{children}
		</nav>
	);
}

export function SearchBox({
	label,
	placeholder,
	value,
	onChange,
}: {
	label: string;
	placeholder: string;
	value: string;
	onChange: (value: string) => void;
}) {
	const id = useId();

	return (
		<div className="relative">
			<label htmlFor={id} className="sr-only">
				{label}
			</label>
			<Search
				className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-cream/50"
				aria-hidden="true"
			/>
			<input
				id={id}
				type="search"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				autoComplete="off"
				className="h-11 w-full rounded-full border border-cream/15 bg-white/70 pr-4 pl-10 text-base outline-none placeholder:text-cream/40 focus-visible:border-lime focus-visible:ring-2 focus-visible:ring-lime/30"
			/>
		</div>
	);
}

const CHIP_TONES = {
	lime: "bg-lime text-ink",
	dark: "bg-cream text-ink",
	outline: "border border-cream/25 text-cream/80",
	warning: "bg-tomato/15 text-tomato",
	danger: "bg-tomato text-ink",
} as const;

export type ChipTone = keyof typeof CHIP_TONES;

export function Chip({
	tone,
	children,
}: {
	tone: ChipTone;
	children: ReactNode;
}) {
	return (
		<span
			className={cn(
				"inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
				CHIP_TONES[tone],
			)}
		>
			{children}
		</span>
	);
}

/** Key figures: each label (`<dt>`) right before its value (`<dd>`). */
export function Figures({ children }: { children: ReactNode }) {
	return <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</dl>;
}

export function Figure({
	label,
	value,
	highlight = false,
}: {
	label: string;
	value: ReactNode;
	highlight?: boolean;
}) {
	return (
		<div
			className={cn(
				"flex flex-col-reverse justify-end gap-1 rounded-[20px] border p-4",
				highlight
					? "border-lime bg-lime text-ink"
					: "border-cream/10 bg-white/70",
			)}
		>
			<dt
				className={cn(
					"text-sm leading-snug",
					highlight ? "text-ink/80" : "text-cream/70",
				)}
			>
				{label}
			</dt>
			<dd className="text-2xl font-extrabold tracking-[-0.03em] tabular-nums md:text-3xl">
				{value}
			</dd>
		</div>
	);
}

/**
 * A table on large screens, a stack of cards below: the header row is only read by screen
 * readers, and each cell shows its own label (`CellLabel`) instead.
 */
export const tableClass = cn(
	"w-full text-left text-sm",
	"max-lg:block max-lg:[&_tbody]:grid max-lg:[&_tbody]:gap-3 max-lg:[&_thead]:sr-only",
	"max-lg:[&_tr]:grid max-lg:[&_tr]:gap-2 max-lg:[&_tr]:rounded-[20px] max-lg:[&_tr]:border max-lg:[&_tr]:border-cream/10 max-lg:[&_tr]:bg-white/70 max-lg:[&_tr]:p-4",
	"max-lg:[&_td]:flex max-lg:[&_td]:items-center max-lg:[&_td]:justify-between max-lg:[&_td]:gap-3",
	"lg:[&_th]:border-b lg:[&_th]:border-cream/10 lg:[&_th]:px-4 lg:[&_th]:py-3 lg:[&_th]:text-xs lg:[&_th]:font-semibold lg:[&_th]:tracking-[0.12em] lg:[&_th]:text-cream/60 lg:[&_th]:uppercase",
	"lg:[&_td]:border-b lg:[&_td]:border-cream/10 lg:[&_td]:px-4 lg:[&_td]:py-3 lg:[&_tbody_tr:last-child_td]:border-b-0 lg:[&_tbody_tr:hover]:bg-cream/5",
);

export const tableFrameClass =
	"lg:overflow-hidden lg:rounded-[24px] lg:border lg:border-cream/10 lg:bg-white/70";

export function CellLabel({ children }: { children: ReactNode }) {
	return (
		<span aria-hidden="true" className={cn(labelClass, "lg:hidden")}>
			{children}
		</span>
	);
}

export function EmptyResult({ children }: { children: ReactNode }) {
	return (
		<p className="rounded-[24px] border border-dashed border-cream/20 p-8 text-center text-cream/70">
			{children}
		</p>
	);
}
