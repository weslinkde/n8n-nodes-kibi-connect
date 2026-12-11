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

const R = 'contact';
const show = { resource: [R] };

export const contactDescription: INodeProperties[] = [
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
				action: 'Create a contact',
				description: 'Add a person to the address book. Calling this twice creates two contacts.',
				routing: {
					request: { method: 'POST', url: '/contacts' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Delete External Ref',
				value: 'deleteExternalRef',
				action: 'Unlink a contact from its external ID',
				description: 'Release the external ID without touching the contact itself',
				routing: {
					request: { method: 'DELETE', url: '=/contacts/{{$parameter.contactId}}/external-ref' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a contact',
				description: 'Read one contact',
				routing: {
					request: { method: 'GET', url: '=/contacts/{{$parameter.contactId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many contacts',
				description: 'Read the contacts the token owner may see',
				routing: {
					request: { method: 'GET', url: '/contacts' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Link to External ID',
				value: 'setExternalRef',
				action: 'Link a contact to an external ID',
				description:
					'Record under which ID your integration knows a contact that already exists in both systems',
				routing: {
					request: { method: 'PUT', url: '=/contacts/{{$parameter.contactId}}/external-ref' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a contact',
				description: 'Change the fields sent; everything else stays as it is',
				routing: {
					request: { method: 'PATCH', url: '=/contacts/{{$parameter.contactId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Upsert by External ID',
				value: 'upsertByExternalId',
				action: 'Create or update a contact by external ID',
				description: 'Create the contact, or update the one already mapped to this ID',
				routing: {
					request: { method: 'PUT', url: '/contacts/by-external-id' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'upsertByExternalId',
	},

	{
		displayName:
			'Address book operations need the contacts:read / contacts:write scopes. A new contact needs a first or a last name.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['create', 'upsertByExternalId'] } },
	},

	ulidField(
		'Contact ID',
		'contactId',
		R,
		['get', 'update', 'setExternalRef', 'deleteExternalRef'],
		'The contact to act on.',
	),
	externalIdField(R, ['upsertByExternalId']),
	linkExternalIdField(R, ['setExternalRef']),

	{
		displayName: 'Additional Fields',
		name: 'contactFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['create', 'update', 'upsertByExternalId'] } },
		options: [
			{
				displayName: 'Birthday',
				name: 'birthday',
				type: 'string',
				default: '',
				placeholder: '1980-04-23',
				description: 'As YYYY-MM-DD',
				routing: { request: { body: { birthday: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Company External ID',
				name: 'companyExternalId',
				type: 'string',
				default: '',
				description:
					'Instead of Company ID: the external ID under which this integration mapped the company. Sync companies first.',
				routing: { request: { body: { company_external_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Company ID',
				name: 'companyId',
				type: 'string',
				default: '',
				description:
					"The company the contact works for, by Kibi ID. The contact then follows the company's visibility.",
				routing: { request: { body: { company_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'First Name',
				name: 'firstName',
				type: 'string',
				default: '',
				routing: { request: { body: { first_name: '={{ $value }}' } } },
			},
			{
				displayName: 'Function',
				name: 'function',
				type: 'string',
				default: '',
				placeholder: 'Head of Purchasing',
				description: 'The job title at the company',
				routing: { request: { body: { function: '={{ $value }}' } } },
			},
			{
				displayName: 'Last Name',
				name: 'lastName',
				type: 'string',
				default: '',
				routing: { request: { body: { last_name: '={{ $value }}' } } },
			},
			{
				displayName: 'Mobile',
				name: 'mobile',
				type: 'string',
				default: '',
				routing: { request: { body: { mobile: '={{ $value }}' } } },
			},
			...ADDRESS_FIELDS,
			...visibilityOptions(true),
		],
	},

	externalDisplayField(R, ['upsertByExternalId', 'setExternalRef']),

	searchField(R, 'getAll', 'Matches first name, last name, email or company name'),
	filterExternalIdField(R, 'getAll'),
	...changeScanFields(R, 'getAll'),
	...returnAll(R, 'getAll'),
];
