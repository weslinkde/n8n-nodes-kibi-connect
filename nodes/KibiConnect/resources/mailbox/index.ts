import type { INodeProperties } from 'n8n-workflow';

import { returnAll, unwrapData } from '../../shared/descriptions';
import { ulidField } from '../../shared/fields';

const R = 'mailbox';
const show = { resource: [R] };

export const mailboxDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a mailbox',
				description: 'One mailbox with its aliases, out-of-office and signatures',
				routing: {
					request: { method: 'GET', url: '=/mailboxes/{{$parameter.mailboxId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many mailboxes',
				description: 'The Kibi Mail mailboxes, ordered by address',
				routing: {
					request: { method: 'GET', url: '/mailboxes' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'getAll',
	},

	{
		displayName:
			"Needs the mail:read scope. A system administrator's token lists every mailbox of the tenant; anybody else's only their own.",
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['getAll'] } },
	},

	ulidField('Mailbox ID', 'mailboxId', R, ['get'], 'The mailbox to read.'),

	...returnAll(R, 'getAll'),
];
