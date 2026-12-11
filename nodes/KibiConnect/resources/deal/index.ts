import type { INodeProperties } from 'n8n-workflow';

import {
	externalDisplayField,
	filterExternalIdField,
	linkExternalIdField,
	visibilityOptions,
} from '../../shared/crm';
import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import { changeScanFields, externalIdField, ulidField } from '../../shared/fields';

const R = 'deal';
const show = { resource: [R] };

const STATUS_OPTIONS = [
	{ name: 'Lost', value: 'lost' },
	{ name: 'Open', value: 'open' },
	{ name: 'Won', value: 'won' },
];

export const dealDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a deal',
				description:
					'Move the deal to the trash. The mapping stays, so a later upsert with the same external ID restores it.',
				routing: {
					request: { method: 'DELETE', url: '=/deals/{{$parameter.dealId}}' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Delete External Ref',
				value: 'deleteExternalRef',
				action: 'Unlink a deal from its external ID',
				description: 'Release the external ID without touching the deal itself',
				routing: {
					request: { method: 'DELETE', url: '=/deals/{{$parameter.dealId}}/external-ref' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a deal',
				description: 'Read one deal',
				routing: {
					request: { method: 'GET', url: '=/deals/{{$parameter.dealId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many deals',
				description: 'Read the deals the token owner may see',
				routing: {
					request: { method: 'GET', url: '/deals' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Pipelines',
				value: 'getPipelines',
				action: 'Get the deal pipelines',
				description: 'Every pipeline of the tenant with its stages in board order',
				routing: {
					request: { method: 'GET', url: '/deal-pipelines' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Tags',
				value: 'getTags',
				action: 'Get the CRM tags',
				description: 'Every tag on a contact or company the token owner may see, with its count',
				routing: {
					request: { method: 'GET', url: '/crm-tags' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Link to External ID',
				value: 'setExternalRef',
				action: 'Link a deal to an external ID',
				description:
					'Record under which ID your integration knows a deal that exists in both systems',
				routing: {
					request: { method: 'PUT', url: '=/deals/{{$parameter.dealId}}/external-ref' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a deal',
				description: 'Change the fields sent; a stage change is recorded like a move on the board',
				routing: {
					request: { method: 'PATCH', url: '=/deals/{{$parameter.dealId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Upsert by External ID',
				value: 'upsertByExternalId',
				action: 'Create or update a deal by external ID',
				description: 'Create the deal, or update the one already mapped to this ID',
				routing: {
					request: { method: 'PUT', url: '/deals/by-external-id' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'upsertByExternalId',
	},

	{
		displayName:
			'Deals need the deals:read / deals:write scopes, Get Tags needs contacts:read. Deals are created through Upsert by External ID, which keeps a repeated run from creating duplicates.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['upsertByExternalId', 'getAll'] } },
	},

	ulidField(
		'Deal ID',
		'dealId',
		R,
		['get', 'update', 'delete', 'setExternalRef', 'deleteExternalRef'],
		'The deal to act on.',
	),
	externalIdField(R, ['upsertByExternalId']),
	linkExternalIdField(R, ['setExternalRef']),

	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		placeholder: 'Rollout for 120 employees',
		description: 'The deal title. Required when the deal is new.',
		displayOptions: { show: { ...show, operation: ['upsertByExternalId'] } },
		routing: { request: { body: { title: '={{ $value || undefined }}' } } },
	},

	{
		displayName: 'Additional Fields',
		name: 'dealFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['update', 'upsertByExternalId'] } },
		options: [
			{
				displayName: 'Company External ID',
				name: 'companyExternalId',
				type: 'string',
				default: '',
				description:
					'Instead of Company ID: the ID under which this integration mapped the company',
				routing: { request: { body: { company_external_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Company ID',
				name: 'companyId',
				type: 'string',
				default: '',
				routing: { request: { body: { company_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Contact External ID',
				name: 'contactExternalId',
				type: 'string',
				default: '',
				description:
					'Instead of Contact ID: the ID under which this integration mapped the contact',
				routing: { request: { body: { contact_external_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Contact ID',
				name: 'contactId',
				type: 'string',
				default: '',
				routing: { request: { body: { contact_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Currency',
				name: 'currency',
				type: 'options',
				default: 'EUR',
				options: [
					{ name: 'CHF', value: 'CHF' },
					{ name: 'EUR', value: 'EUR' },
					{ name: 'GBP', value: 'GBP' },
					{ name: 'USD', value: 'USD' },
				],
				routing: { request: { body: { currency: '={{ $value }}' } } },
			},
			{
				displayName: 'Expected Close Date',
				name: 'expectedCloseDate',
				type: 'dateTime',
				default: '',
				hint: 'Only the day is kept',
				routing: {
					request: {
						body: {
							expected_close_date:
								'={{ $value ? new Date($value).toISOString().slice(0, 10) : undefined }}',
						},
					},
				},
			},
			{
				displayName: 'Lost Reason',
				name: 'lostReason',
				type: 'string',
				default: '',
				description: 'Required when the deal ends up lost and has no reason yet',
				routing: { request: { body: { lost_reason: '={{ $value || undefined }}' } } },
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
				displayName: 'Owner Email',
				name: 'ownerEmail',
				type: 'string',
				default: '',
				placeholder: 'name@email.com',
				description: 'The responsible member, by email. Must be a member, not a guest.',
				routing: { request: { body: { owner_email: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Owner ID',
				name: 'ownerId',
				type: 'string',
				default: '',
				description: 'The responsible member, by user ID',
				routing: { request: { body: { owner_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Pipeline',
				name: 'pipeline',
				type: 'string',
				default: '',
				description:
					'Pipeline by name (case-insensitive) or by ID. Left out on a new deal: the default pipeline.',
				routing: {
					request: {
						body: {
							pipeline_id: '={{ /^[0-9A-Za-z]{26}$/.test($value) ? $value : undefined }}',
							pipeline: '={{ $value && !/^[0-9A-Za-z]{26}$/.test($value) ? $value : undefined }}',
						},
					},
				},
			},
			{
				displayName: 'Probability',
				name: 'probability',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 100 },
				default: 50,
				description: "The deal's own probability in percent. Left out, it follows the stage.",
				routing: { request: { body: { probability: '={{ $value }}' } } },
			},
			{
				displayName: 'Stage',
				name: 'stage',
				type: 'string',
				default: '',
				description: 'Stage by name within the pipeline (case-insensitive) or by ID',
				routing: {
					request: {
						body: {
							stage_id: '={{ /^[0-9A-Za-z]{26}$/.test($value) ? $value : undefined }}',
							stage: '={{ $value && !/^[0-9A-Za-z]{26}$/.test($value) ? $value : undefined }}',
						},
					},
				},
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'open',
				description:
					"Shortcut without a stage: Won and Lost move the deal into the pipeline's first stage of that kind",
				options: STATUS_OPTIONS,
				routing: { request: { body: { status: '={{ $value }}' } } },
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				displayOptions: { show: { '/operation': ['update'] } },
				routing: { request: { body: { title: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Value',
				name: 'value',
				type: 'number',
				typeOptions: { numberPrecision: 2 },
				default: 0,
				description: 'The amount in the currency, e.g. 1234.50. Sent to Kibi in cents.',
				routing: { request: { body: { value_cents: '={{ Math.round($value * 100) }}' } } },
			},
			...visibilityOptions(false),
		],
	},

	externalDisplayField(R, ['upsertByExternalId', 'setExternalRef']),

	{
		displayName: 'Filters',
		name: 'dealFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Company ID',
				name: 'companyId',
				type: 'string',
				default: '',
				routing: { request: { qs: { company_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Contact ID',
				name: 'contactId',
				type: 'string',
				default: '',
				routing: { request: { qs: { contact_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Deleted Deals',
				name: 'trashed',
				type: 'options',
				default: '',
				options: [
					{ name: 'Leave Out', value: '' },
					{ name: 'Include', value: 'with' },
					{ name: 'Only Deleted', value: 'only' },
				],
				routing: { request: { qs: { trashed: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Pipeline ID',
				name: 'pipelineId',
				type: 'string',
				default: '',
				routing: { request: { qs: { pipeline_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'open',
				options: STATUS_OPTIONS,
				routing: { request: { qs: { status: '={{ $value }}' } } },
			},
		],
	},

	filterExternalIdField(R, 'getAll'),
	...changeScanFields(R, 'getAll'),
	...returnAll(R, 'getAll'),
];
