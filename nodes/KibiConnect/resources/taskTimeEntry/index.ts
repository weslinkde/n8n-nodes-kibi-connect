import type { INodeProperties } from 'n8n-workflow';

import { filterExternalIdField, linkExternalIdField } from '../../shared/crm';
import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import {
	DATE_TIME_HINT,
	changeScanFields,
	conditionalWriteField,
	ulidField,
} from '../../shared/fields';

const R = 'taskTimeEntry';
const show = { resource: [R] };

const DAY = '={{ $value ? new Date($value).toISOString().slice(0, 10) : undefined }}';
const MOMENT = '={{ $value ? new Date($value).toISOString() : undefined }}';

export const taskTimeEntryDescription: INodeProperties[] = [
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
				action: 'Book time on a task',
				description:
					'Book minutes on a task for the token owner, or for somebody else as a group manager',
				routing: {
					request: { method: 'POST', url: '/task-time-entries' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a task time entry',
				description: 'A locked (billed) entry needs a reason',
				routing: {
					request: { method: 'DELETE', url: '=/task-time-entries/{{$parameter.entryId}}' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Delete External Ref',
				value: 'deleteExternalRef',
				action: 'Unlink a task time entry from its external ID',
				description: 'Release the external ID; the booking stays',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/task-time-entries/{{$parameter.entryId}}/external-ref',
					},
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a task time entry',
				description: 'Read one booking',
				routing: {
					request: { method: 'GET', url: '=/task-time-entries/{{$parameter.entryId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many task time entries',
				description: 'The bookings the token owner may read, across many groups — what a billing sync reads',
				routing: {
					request: { method: 'GET', url: '/task-time-entries' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Link to External ID',
				value: 'setExternalRef',
				action: 'Link a task time entry to an external ID',
				description:
					'Record under which ID your integration knows this booking, e.g. an ERP timesheet line',
				routing: {
					request: {
						method: 'PUT',
						url: '=/task-time-entries/{{$parameter.entryId}}/external-ref',
					},
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Lock as Billed',
				value: 'lock',
				action: 'Lock a task time entry as billed',
				description:
					'Call once the booking was invoiced. From then on only a group manager may change it, with a reason.',
				routing: {
					request: { method: 'PUT', url: '=/task-time-entries/{{$parameter.entryId}}/lock' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Unlock',
				value: 'unlock',
				action: 'Unlock a billed task time entry',
				description: 'For a cancelled invoice or a credit note. Group managers only.',
				routing: {
					request: { method: 'PUT', url: '=/task-time-entries/{{$parameter.entryId}}/unlock' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a task time entry',
				description: 'Change the fields sent; the task and group never change',
				routing: {
					request: { method: 'PUT', url: '=/task-time-entries/{{$parameter.entryId}}' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'getAll',
	},

	{
		displayName:
			'Task time needs the task-times:read / task-times:write scopes, and only works on tasks in a group that counts bookings as task time. Clocking in and out is a different thing and lives on Time Tracking.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['create', 'getAll'] } },
	},

	ulidField(
		'Entry ID',
		'entryId',
		R,
		['get', 'update', 'delete', 'lock', 'unlock', 'setExternalRef', 'deleteExternalRef'],
		'The booking to act on.',
	),
	linkExternalIdField(R, ['setExternalRef']),

	{
		displayName: 'Task ID',
		name: 'taskId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '01J8ZP9K7QW3X2YB5M4N6R8TVC',
		description: 'The task the time is booked on',
		displayOptions: { show: { ...show, operation: ['create'] } },
		routing: { request: { body: { task_id: '={{ $value }}' } } },
	},
	{
		displayName: 'Date',
		name: 'date',
		type: 'dateTime',
		required: true,
		default: '',
		description: 'The day the work was done. Only the day is kept.',
		displayOptions: { show: { ...show, operation: ['create'] } },
		routing: { request: { body: { date: DAY } } },
	},
	{
		displayName: 'Minutes',
		name: 'minutes',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1 },
		default: 30,
		description: 'Whole minutes; never rounded',
		displayOptions: { show: { ...show, operation: ['create'] } },
		routing: { request: { body: { minutes: '={{ $value }}' } } },
	},

	{
		displayName: 'Additional Fields',
		name: 'entryFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
		options: [
			{
				displayName: 'Billable',
				name: 'billable',
				type: 'boolean',
				default: true,
				description: 'Whether the time is billable. Not billable needs a group manager.',
				routing: { request: { body: { billable: '={{ $value }}' } } },
			},
			{
				displayName: 'Date',
				name: 'date',
				type: 'dateTime',
				default: '',
				displayOptions: { show: { '/operation': ['update'] } },
				routing: { request: { body: { date: DAY } } },
			},
			{
				displayName: 'Ended At',
				name: 'endedAt',
				type: 'dateTime',
				default: '',
				hint: DATE_TIME_HINT,
				routing: { request: { body: { ended_at: MOMENT } } },
			},
			{
				displayName: 'Minutes',
				name: 'minutes',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 30,
				displayOptions: { show: { '/operation': ['update'] } },
				routing: { request: { body: { minutes: '={{ $value }}' } } },
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				routing: { request: { body: { note: '={{ $value }}' } } },
			},
			{
				displayName: 'Reason',
				name: 'reason',
				type: 'string',
				default: '',
				description: 'Required when the entry is locked (billed); written to the activity log',
				routing: { request: { body: { reason: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Started At',
				name: 'startedAt',
				type: 'dateTime',
				default: '',
				hint: DATE_TIME_HINT,
				routing: { request: { body: { started_at: MOMENT } } },
			},
			{
				displayName: 'User ID',
				name: 'userId',
				type: 'string',
				default: '',
				description: 'Book for somebody else (group managers only). Defaults to the token owner.',
				displayOptions: { show: { '/operation': ['create'] } },
				routing: { request: { body: { user_id: '={{ $value || undefined }}' } } },
			},
		],
	},

	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		default: '',
		description: 'Why — written to the activity log. Required to delete a locked entry.',
		displayOptions: { show: { ...show, operation: ['delete', 'lock', 'unlock'] } },
		routing: {
			request: {
				body: { reason: '={{ $parameter.operation !== "delete" && $value ? $value : undefined }}' },
				qs: { reason: '={{ $parameter.operation === "delete" && $value ? $value : undefined }}' },
			},
		},
	},

	conditionalWriteField(R, ['update', 'lock', 'unlock']),

	{
		displayName: 'Filters',
		name: 'entryFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Billable',
				name: 'billable',
				type: 'boolean',
				default: true,
				routing: { request: { qs: { billable: '={{ $value ? "true" : "false" }}' } } },
			},
			{
				displayName: 'From',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'Only bookings on or after this day',
				routing: { request: { qs: { from: DAY } } },
			},
			{
				displayName: 'Group ID',
				name: 'group',
				type: 'string',
				default: '',
				routing: { request: { qs: { group: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Locked',
				name: 'locked',
				type: 'boolean',
				default: false,
				description:
					'Whether to return only billed bookings (on) or only bookings not billed yet (off)',
				routing: { request: { qs: { locked: '={{ $value ? "true" : "false" }}' } } },
			},
			{
				displayName: 'Task ID',
				name: 'task',
				type: 'string',
				default: '',
				routing: { request: { qs: { task: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'Only bookings on or before this day',
				routing: { request: { qs: { to: DAY } } },
			},
			{
				displayName: 'User ID',
				name: 'user',
				type: 'string',
				default: '',
				routing: { request: { qs: { user: '={{ $value || undefined }}' } } },
			},
		],
	},

	filterExternalIdField(R, 'getAll'),
	...changeScanFields(R, 'getAll'),
	...returnAll(R, 'getAll'),
];
