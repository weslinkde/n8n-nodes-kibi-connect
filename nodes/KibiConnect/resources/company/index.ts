import type { INodeProperties } from 'n8n-workflow';

import {
	ADDRESS_FIELDS,
	externalDisplayField,
	filterExternalIdField,
	linkExternalIdField,
	searchField,
	visibilityOptions,
} from '../../shared/crm';
import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import { changeScanFields, externalIdField, ulidField } from '../../shared/fields';

const R = 'company';
const show = { resource: [R] };

export const companyDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a company',
				description: 'Add a company to the address book. Calling this twice creates two companies.',
				routing: {
					request: { method: 'POST', url: '/companies' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Delete External Ref',
				value: 'deleteExternalRef',
				action: 'Unlink a company from its external ID',
				description: 'Release the external ID without touching the company itself',
				routing: {
					request: { method: 'DELETE', url: '=/companies/{{$parameter.companyId}}/external-ref' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a company',
				description: 'Read one company',
				routing: {
					request: { method: 'GET', url: '=/companies/{{$parameter.companyId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many companies',
				description: 'Read the companies the token owner may see',
				routing: {
					request: { method: 'GET', url: '/companies' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Link to External ID',
				value: 'setExternalRef',
				action: 'Link a company to an external ID',
				description:
					'Record under which ID your integration knows a company that already exists in both systems',
				routing: {
					request: { method: 'PUT', url: '=/companies/{{$parameter.companyId}}/external-ref' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a company',
				description: 'Change the fields sent; everything else stays as it is',
				routing: {
					request: { method: 'PATCH', url: '=/companies/{{$parameter.companyId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Upsert by External ID',
				value: 'upsertByExternalId',
				action: 'Create or update a company by external ID',
				description: 'Create the company, or update the one already mapped to this ID',
				routing: {
					request: { method: 'PUT', url: '/companies/by-external-id' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'upsertByExternalId',
	},

	{
		displayName:
			'Address book operations need the contacts:read / contacts:write scopes. Use Upsert by External ID for anything that runs repeatedly — Create has no memory.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['create', 'getAll'] } },
	},

	ulidField(
		'Company ID',
		'companyId',
		R,
		['get', 'update', 'setExternalRef', 'deleteExternalRef'],
		'The company to act on.',
	),
	externalIdField(R, ['upsertByExternalId']),
	linkExternalIdField(R, ['setExternalRef']),

	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'Muster GmbH',
		description: 'The company name. On Upsert it is required only when the company is new.',
		displayOptions: { show: { ...show, operation: ['create', 'upsertByExternalId'] } },
		routing: { request: { body: { name: '={{ $value }}' } } },
	},

	{
		displayName: 'Additional Fields',
		name: 'companyFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['create', 'update', 'upsertByExternalId'] } },
		options: [
			...ADDRESS_FIELDS,
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'A new name (Update only — Create and Upsert take it above)',
				displayOptions: { show: { '/operation': ['update'] } },
				routing: { request: { body: { name: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Parent Company ID',
				name: 'parentCompanyId',
				type: 'string',
				default: '',
				description: 'The company this one belongs to, by ID',
				displayOptions: { show: { '/operation': ['update', 'upsertByExternalId'] } },
				routing: { request: { body: { parent_company_ulid: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Website',
				name: 'website',
				type: 'string',
				default: '',
				placeholder: 'https://example.com',
				routing: { request: { body: { website: '={{ $value }}' } } },
			},
			...visibilityOptions(true),
		],
	},

	externalDisplayField(R, ['upsertByExternalId', 'setExternalRef']),

	searchField(R, 'getAll', 'Matches the company name, email or city'),
	filterExternalIdField(R, 'getAll'),
	...changeScanFields(R, 'getAll'),
	...returnAll(R, 'getAll'),
];
