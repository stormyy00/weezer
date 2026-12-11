import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMockNotice } from "@/components/admin/shared";
import type { RawEvent } from "@/types/events";
import type { OrganizationRecord } from "@/fn/organization";

/**
 * Edit forms for the admin detail pages. UI only for now: Save shows the
 * payload. In Part 2, wire to an `updateEvent` / `updateOrganization` server
 * fn (src/fn/events.ts `updateEvents` only bumps updatedAt today).
 */

const Field = ({
	label,
	children,
	className,
}: {
	label: string;
	children: ReactNode;
	className?: string;
}) => (
	<div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
		<Label>{label}</Label>
		{children}
	</div>
);

/** ISO -> value for <input type="datetime-local"> (keeps the DB's PT-as-UTC convention) */
const toLocalInput = (iso: string | null | undefined) =>
	iso ? iso.slice(0, 16) : "";

const FormShell = ({
	title,
	children,
	onCancel,
	onSave,
	notice,
}: {
	title: string;
	children: ReactNode;
	onCancel: () => void;
	onSave: () => void;
	notice: ReactNode;
}) => (
	<form
		className="mt-6 flex flex-col gap-4 rounded-xl border border-ucr-blue/30 bg-ucr-blue/5 p-5 dark:border-ucr-gold/30 dark:bg-ucr-gold/5"
		onSubmit={(e) => {
			e.preventDefault();
			onSave();
		}}
	>
		<div className="flex items-center justify-between">
			<h2 className="text-lg font-semibold">{title}</h2>
			<span className="text-xs text-muted-foreground">
				Mock: saving is not wired yet
			</span>
		</div>
		{children}
		<div className="flex justify-end gap-2">
			<Button type="button" variant="outline" onClick={onCancel}>
				Cancel
			</Button>
			<Button
				type="submit"
				className="bg-ucr-blue text-white hover:bg-ucr-blue/90 dark:bg-ucr-gold dark:text-black"
			>
				Save changes
			</Button>
		</div>
		{notice}
	</form>
);

export const EventEditForm = ({
	event,
	onCancel,
}: {
	event: RawEvent;
	onCancel: () => void;
}) => {
	const [notice, notify] = useMockNotice();
	const [form, setForm] = useState({
		title: event.title,
		startAt: toLocalInput(event.start_time),
		endAt: toLocalInput(event.end_time),
		location: event.location?.name ?? "",
		description: event.description ?? "",
		organizationIds: (event.organizationIds ?? []).join(", "),
		postUrl: event.original_post,
	});
	const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
		setForm((f) => ({ ...f, [k]: e.target.value }));

	return (
		<FormShell
			title="Edit event"
			onCancel={onCancel}
			onSave={() =>
				notify(`updateEvent ${JSON.stringify({ id: event.id, ...form })}`)
			}
			notice={notice}
		>
			<div className="grid gap-4 md:grid-cols-2">
				<Field label="Title" className="md:col-span-2">
					<Input value={form.title} onChange={set("title")} />
				</Field>
				<Field label="Starts">
					<Input
						type="datetime-local"
						value={form.startAt}
						onChange={set("startAt")}
					/>
				</Field>
				<Field label="Ends">
					<Input
						type="datetime-local"
						value={form.endAt}
						onChange={set("endAt")}
					/>
				</Field>
				<Field label="Location" className="md:col-span-2">
					<Input value={form.location} onChange={set("location")} />
				</Field>
				<Field label="Description" className="md:col-span-2">
					<Textarea
						rows={5}
						value={form.description}
						onChange={set("description")}
					/>
				</Field>
				<Field label="Organization ids (comma separated)">
					<Input
						value={form.organizationIds}
						onChange={set("organizationIds")}
					/>
				</Field>
				<Field label="Source post URL">
					<Input value={form.postUrl} onChange={set("postUrl")} />
				</Field>
			</div>
		</FormShell>
	);
};

export const OrgEditForm = ({
	org,
	onCancel,
}: {
	org: OrganizationRecord;
	onCancel: () => void;
}) => {
	const [notice, notify] = useMockNotice();
	const [form, setForm] = useState({
		name: org.name,
		instagramHandle: org.instagramHandle ?? "",
		category: org.category ?? "",
		profileUrl: org.profileUrl ?? "",
		logoUrl: org.logoUrl ?? "",
		bio: org.bio ?? "",
		status: String(org.status),
	});
	const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
		setForm((f) => ({ ...f, [k]: e.target.value }));

	return (
		<FormShell
			title="Edit organization"
			onCancel={onCancel}
			onSave={() =>
				notify(
					`updateOrganization ${JSON.stringify({ id: org.id, ...form, status: Number(form.status) })}`,
				)
			}
			notice={notice}
		>
			<div className="grid gap-4 md:grid-cols-2">
				<Field label="Name">
					<Input value={form.name} onChange={set("name")} />
				</Field>
				<Field label="Status">
					<select
						value={form.status}
						onChange={set("status")}
						className="h-9 rounded-md border bg-background px-2 text-sm"
					>
						<option value="1">Active</option>
						<option value="0">Pending</option>
						<option value="-1">Rejected</option>
					</select>
				</Field>
				<Field label="Instagram handle">
					<Input
						value={form.instagramHandle}
						onChange={set("instagramHandle")}
						placeholder="without @"
					/>
				</Field>
				<Field label="Category">
					<Input value={form.category} onChange={set("category")} />
				</Field>
				<Field label="HighlanderLink URL">
					<Input value={form.profileUrl} onChange={set("profileUrl")} />
				</Field>
				<Field label="Logo URL">
					<Input value={form.logoUrl} onChange={set("logoUrl")} />
				</Field>
				<Field label="Bio" className="md:col-span-2">
					<Textarea rows={4} value={form.bio} onChange={set("bio")} />
				</Field>
			</div>
		</FormShell>
	);
};
