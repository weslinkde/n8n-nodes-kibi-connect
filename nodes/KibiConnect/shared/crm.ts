import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';

/**
 * Turns a comma-separated string (or an array an expression produced) into
 * the list the API expects. Empty input yields `undefined`, so the field is
 * left out of the body and the stored value stays as it is.
 */
export const CSV_TO_LIST =
	"={{ (() => { const v = $value; if (v === undefined || v === null || v === '') return undefined; const list = Array.isArray(v) ? v : String(v).split(','); const out = list.map((s) => String(s).trim()).filter((s) => s !== ''); return out.length ? out : undefined; })() }}";

export const VISIBILITY_OPTIONS: INodePropertyOptions[] = [
	{ name: 'Everyone', value: 'everyone', description: 'Every member of the tenant' },
	{ name: 'Group', value: 'group', description: 'Members of the groups named under Group IDs' },
	{ name: 'Private', value: 'private', description: 'Only the token owner' },
];

/** Visibility, groups and tags — shared by contacts, companies and deals. */
export function visibilityOptions(withTags: boolean): INodeProperties[] {
	const fields: INodeProperties[] = [
		{
			displayName: 'Visibility',
			name: 'visibility',
			type: 'options',
			default: 'everyone',
			description: 'Who may see the record in Kibi',
			options: VISIBILITY_OPTIONS,
			routing: { request: { body: { visibility: '={{ $value }}' } } },
		},
		{
			displayName: 'Group IDs',
			name: 'groupIds',
			type: 'string',
			default: '',
			placeholder: '01J8ZP9K7QW3X2YB5M4N6R8TVC,01J8ZQ2M4XB7Y9C1D3E5F7G9HJ',
			description:
				'Comma-separated group IDs that may see the record when Visibility is Group. The token owner has to be a member of each.',
			routing: { request: { body: { group_ids: CSV_TO_LIST } } },
		},
	];

	if (withTags) {
		fields.push(
			{
				displayName: 'Tags',
				name: 'tags',
				type: 'string',
				default: '',
				placeholder: 'Handwerk,Scada',
				description: 'Comma-separated CRM tags by name. Left out, the tags stay as they are.',
				routing: { request: { body: { tags: CSV_TO_LIST } } },
			},
			{
				displayName: 'Tags Mode',
				name: 'tagsMode',
				type: 'options',
				default: 'managed',
				description: 'What happens to tags that are on the record but not in Tags',
				options: [
					{
						name: 'Managed',
						value: 'managed',
						description: 'Remove only tags this integration set itself earlier',
					},
					{
						name: 'Replace',
						value: 'replace',
						description: 'The record ends up with exactly the tags sent',
					},
				],
				routing: { request: { body: { tags_mode: '={{ $value }}' } } },
			},
		);
	}

	return fields;
}

/**
 * The "Linked with" card internal users see on a mapped record: where it
 * comes from, a label and an https link. Plain text only — never prices.
 */
export function externalDisplayField(resource: string, operations: string[]): INodeProperties {
	return {
		displayName: 'Linked Record Card',
		name: 'externalDisplay',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		description:
			'What people in Kibi see of the linked record in the source system ("Linked with"). Plain text only, never prices or amounts.',
		displayOptions: { show: { resource: [resource], operation: operations } },
		options: [
			{
				displayName: 'Source',
				name: 'source',
				type: 'string',
				default: '',
				placeholder: 'Odoo',
				description: 'The name of the source system',
			},
			{
				displayName: 'Label',
				name: 'label',
				type: 'string',
				default: '',
				placeholder: 'S00042',
				description: 'How the record is called there',
			},
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				default: '',
				placeholder: 'https://erp.example.com/odoo/contacts/42',
				description: 'An https link to the record in the source system',
			},
		],
		routing: {
			request: {
				body: {
					external_display:
						'={{ (() => { const d = $value || {}; if (!d.source && !d.label && !d.url) return undefined; const out = {}; if (d.source) out.source = d.source; if (d.label) out.label = d.label; if (d.url) out.url = d.url; return out; })() }}',
				},
			},
		},
	};
}

/** Search, external ID and change-scan filters of the address book lists. */
export function searchField(
	resource: string,
	operation: string,
	description: string,
): INodeProperties {
	return {
		displayName: 'Search',
		name: 'search',
		type: 'string',
		default: '',
		description,
		displayOptions: { show: { resource: [resource], operation: [operation] } },
		routing: { request: { qs: { search: '={{ $value || undefined }}' } } },
	};
}

export function filterExternalIdField(resource: string, operation: string): INodeProperties {
	return {
		displayName: 'Filter by External ID',
		name: 'filterExternalId',
		type: 'string',
		default: '',
		description:
			'Return only the record mapped to this external ID of your integration. The answer stays a list holding one entry or none.',
		displayOptions: { show: { resource: [resource], operation: [operation] } },
		routing: { request: { qs: { external_id: '={{ $value || undefined }}' } } },
	};
}

/** The body of "Link to External ID": an ID that is not the upsert key. */
export function linkExternalIdField(resource: string, operations: string[]): INodeProperties {
	return {
		displayName: 'External ID',
		name: 'linkExternalId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'P-2026-0815',
		description:
			'The ID under which your integration knows this record. Unique per integration across the tenant; an ID that belongs to another record answers 409.',
		displayOptions: { show: { resource: [resource], operation: operations } },
		routing: { request: { body: { external_id: '={{ $value }}' } } },
	};
}

/** The address and contact fields contacts and companies share. */
export const ADDRESS_FIELDS: INodeProperties[] = [
	{
		displayName: 'Address',
		name: 'address',
		type: 'string',
		default: '',
		description: 'Street and house number',
		routing: { request: { body: { address: '={{ $value }}' } } },
	},
	{
		displayName: 'City',
		name: 'city',
		type: 'string',
		default: '',
		routing: { request: { body: { city: '={{ $value }}' } } },
	},
	{
		displayName: 'Country',
		name: 'country',
		type: 'string',
		default: 'DE',
		description: 'Two-letter ISO country code',
		routing: { request: { body: { country: '={{ $value }}' } } },
	},
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		default: '',
		routing: { request: { body: { email: '={{ $value }}' } } },
	},
	{
		displayName: 'Notes',
		name: 'notes',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		routing: { request: { body: { notes: '={{ $value }}' } } },
	},
	{
		displayName: 'Phone',
		name: 'phone',
		type: 'string',
		default: '',
		routing: { request: { body: { phone: '={{ $value }}' } } },
	},
	{
		displayName: 'ZIP',
		name: 'zip',
		type: 'string',
		default: '',
		description: 'Postal code',
		routing: { request: { body: { zip: '={{ $value }}' } } },
	},
];
