import type { INodeProperties } from 'n8n-workflow';

import { filterExternalIdField, linkExternalIdField } from '../../shared/crm';
import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import { DATE_TIME_HINT, changeScanFields } from '../../shared/fields';

const R = 'crmComment';
const show = { resource: [R] };

const recordPath =
	'{{$parameter.recordType === "company" ? "companies" : "contacts"}}/{{$parameter.recordId}}';

export const crmCommentDescription: INodeProperties[] = [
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
				action: 'Delete a CRM comment',
				description: 'Delete a comment the token owner wrote, replies included',
				routing: {
					request: { method: 'DELETE', url: '=/comments/{{$parameter.commentId}}' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Delete External Ref',
				value: 'deleteExternalRef',
				action: 'Unlink a CRM comment from its external ID',
				description: 'Release the external ID; the comment stays',
				routing: {
					request: { method: 'DELETE', url: '=/comments/{{$parameter.commentId}}/external-ref' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a CRM comment',
				description: 'Read one comment',
				routing: {
					request: { method: 'GET', url: '=/comments/{{$parameter.commentId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Deleted',
				value: 'getDeleted',
				action: 'Get deleted CRM comments',
				description:
					'Tombstones of deleted comments, oldest first — what a sync reads to delete its mirrors. Kept for 90 days.',
				routing: {
					request: { method: 'GET', url: '/comments/deleted' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many CRM comments',
				description: 'One scan over the comments on every visible contact and company',
				routing: {
					request: { method: 'GET', url: '/comments' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many for Record',
				value: 'getForRecord',
				action: 'Get the comments on a contact or company',
				description: 'Chronological, replies included',
				routing: {
					request: { method: 'GET', url: `=/${recordPath}/comments` },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Link to External ID',
				value: 'setExternalRef',
				action: 'Link a CRM comment to an external ID',
				description:
					'Record under which ID your integration knows this comment, after writing it into the source system',
				routing: {
					request: { method: 'PUT', url: '=/comments/{{$parameter.commentId}}/external-ref' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a CRM comment',
				description: 'Change the text of a comment the token owner wrote',
				routing: {
					request: { method: 'PATCH', url: '=/comments/{{$parameter.commentId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Upsert on Record by External ID',
				value: 'upsertOnRecord',
				action: 'Create or update a comment on a contact or company',
				description:
					'Mirror a message from the source system: create the comment, or change the one already mapped to this ID',
				routing: {
					request: { method: 'PUT', url: `=/${recordPath}/comments/by-external-id` },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'getAll',
	},

	{
		displayName:
			'Comments on contacts and companies need the comments:read / comments:write scopes. Task comments live on the Task resource.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['getAll', 'upsertOnRecord'] } },
	},

	{
		displayName: 'Comment ID',
		name: 'commentId',
		type: 'number',
		required: true,
		default: 0,
		description: 'The numeric ID of the comment',
		displayOptions: {
			show: {
				...show,
				operation: ['get', 'update', 'delete', 'setExternalRef', 'deleteExternalRef'],
			},
		},
	},

	{
		displayName: 'Record Type',
		name: 'recordType',
		type: 'options',
		default: 'contact',
		options: [
			{ name: 'Contact', value: 'contact' },
			{ name: 'Company', value: 'company' },
		],
		displayOptions: { show: { ...show, operation: ['getForRecord', 'upsertOnRecord'] } },
	},
	{
		displayName: 'Record ID',
		name: 'recordId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '01J8ZP9K7QW3X2YB5M4N6R8TVC',
		description: 'The contact or company the comments belong to',
		displayOptions: { show: { ...show, operation: ['getForRecord', 'upsertOnRecord'] } },
	},

	{
		displayName: 'External ID',
		name: 'externalId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '48213',
		description: 'Your own stable ID for the message in the source system',
		displayOptions: { show: { ...show, operation: ['upsertOnRecord'] } },
		routing: { request: { body: { external_id: '={{ $value }}' } } },
	},
	linkExternalIdField(R, ['setExternalRef']),

	{
		displayName: 'Text',
		name: 'body',
		type: 'string',
		required: true,
		typeOptions: { rows: 4 },
		default: '',
		displayOptions: { show: { ...show, operation: ['update', 'upsertOnRecord'] } },
		routing: { request: { body: { body: '={{ $value }}' } } },
	},

	{
		displayName: 'Additional Fields',
		name: 'commentFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['update', 'upsertOnRecord'] } },
		options: [
			{
				displayName: 'Author Email',
				name: 'authorEmail',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Email of the person who wrote it in the source system',
			},
			{
				displayName: 'Author Name',
				name: 'authorName',
				type: 'string',
				default: '',
				description:
					'Who wrote it in the source system — shown with the comment instead of the token owner',
				routing: {
					request: {
						body: {
							external_author:
								'={{ $value ? { name: $value, email: $parameter.commentFields.authorEmail || undefined, source: $parameter.commentFields.authorSource || undefined } : undefined }}',
						},
					},
				},
			},
			{
				displayName: 'Author Source',
				name: 'authorSource',
				type: 'string',
				default: '',
				placeholder: 'Odoo',
				description: 'The name of the source system, shown with the author',
			},
			{
				displayName: 'Content Format',
				name: 'contentFormat',
				type: 'options',
				default: 'text',
				options: [
					{ name: 'HTML', value: 'html' },
					{ name: 'JSON (Document Tree)', value: 'json' },
					{ name: 'Markdown', value: 'markdown' },
					{ name: 'Plain Text', value: 'text' },
				],
				routing: { request: { body: { content_format: '={{ $value }}' } } },
			},
			{
				displayName: 'Written At',
				name: 'createdAt',
				type: 'dateTime',
				default: '',
				description: 'When the message was written in the source system. Only used on create.',
				hint: DATE_TIME_HINT,
				displayOptions: { show: { '/operation': ['upsertOnRecord'] } },
				routing: {
					request: {
						body: { created_at: '={{ $value ? new Date($value).toISOString() : undefined }}' },
					},
				},
			},
		],
	},

	{
		displayName: 'Filters',
		name: 'commentFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll', 'getDeleted'] } },
		options: [
			{
				displayName: 'Record Type',
				name: 'commentable',
				type: 'options',
				default: 'contact',
				options: [
					{ name: 'Contact', value: 'contact' },
					{ name: 'Company', value: 'company' },
				],
				routing: { request: { qs: { commentable: '={{ $value }}' } } },
			},
			{
				displayName: 'Only Unmapped',
				name: 'unmapped',
				type: 'boolean',
				default: true,
				description:
					'Whether to return only comments the calling integration has not mapped yet — the ones to write into the source system',
				displayOptions: { show: { '/operation': ['getAll'] } },
				routing: { request: { qs: { mapped: '={{ $value ? "false" : undefined }}' } } },
			},
			{
				displayName: 'Deleted Since',
				name: 'since',
				type: 'dateTime',
				default: '',
				hint: DATE_TIME_HINT,
				displayOptions: { show: { '/operation': ['getDeleted'] } },
				routing: {
					request: { qs: { since: '={{ $value ? new Date($value).toISOString() : undefined }}' } },
				},
			},
		],
	},

	filterExternalIdField(R, 'getAll'),
	...changeScanFields(R, 'getAll'),
	...changeScanFields(R, 'getForRecord'),
	...returnAll(R, 'getAll'),
	...returnAll(R, 'getDeleted'),
	...returnAll(R, 'getForRecord'),
];
