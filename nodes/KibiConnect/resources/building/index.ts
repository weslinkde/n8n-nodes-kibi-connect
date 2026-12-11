import type { INodeProperties } from 'n8n-workflow';

import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import { ulidField } from '../../shared/fields';

const R = 'building';
const show = { resource: [R] };

const KIND_OPTIONS = [
	{ name: 'Device', value: 'device' },
	{ name: 'Furniture', value: 'furniture' },
	{ name: 'Locker', value: 'locker' },
	{ name: 'Machine', value: 'machine' },
	{ name: 'Other', value: 'other' },
	{ name: 'Parking Space', value: 'parking' },
	{ name: 'Safety Equipment', value: 'safety' },
	{ name: 'Workplace', value: 'workplace' },
];

const SLOT_OPTIONS = [
	{ name: 'Afternoon', value: 'pm' },
	{ name: 'Morning', value: 'am' },
	{ name: 'Whole Day', value: 'day' },
];

const DAY = '={{ $value ? new Date($value).toISOString().slice(0, 10) : undefined }}';

/**
 * Buildings, floors and what stands on them: desks, parking spaces, lockers,
 * machines. Read-only for the plan itself (drawing a plan is not something a
 * workflow does), plus booking and checking in at shared places.
 */
export const buildingDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Book Place',
				value: 'book',
				action: 'Book a shared place',
				description: 'Book a desk, parking space or locker for one or more days (all or nothing)',
				routing: {
					request: { method: 'POST', url: '=/inventory-items/{{$parameter.itemId}}/bookings' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Cancel Booking',
				value: 'cancelBooking',
				action: 'Cancel a place booking',
				description: 'Cancel a day (or half of it), or what is left of a series',
				routing: {
					request: { method: 'DELETE', url: '=/inventory-items/{{$parameter.itemId}}/bookings' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Check In',
				value: 'checkIn',
				action: 'Check in at a place',
				description:
					"Mark today's booking as checked in; without one, the place is booked for the half day running now",
				routing: {
					request: { method: 'POST', url: '=/inventory-items/{{$parameter.itemId}}/check-in' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Delete Item',
				value: 'deleteItem',
				action: 'Delete an inventory item',
				description:
					'Remove an item from its floor plan; its bookings go with it. Needs a room manager.',
				routing: {
					request: { method: 'DELETE', url: '=/inventory-items/{{$parameter.itemId}}' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a building',
				description: 'Read one building with its floors',
				routing: {
					request: { method: 'GET', url: '=/buildings/{{$parameter.buildingId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Floor',
				value: 'getFloor',
				action: 'Get a floor',
				description: 'The floor with its areas and every inventory item on it',
				routing: {
					request: { method: 'GET', url: '=/floors/{{$parameter.floorId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Floor Bookings',
				value: 'getFloorBookings',
				action: 'Get the place bookings of a floor',
				description: 'One entry per booked half day of the floor on one day',
				routing: {
					request: { method: 'GET', url: '=/floors/{{$parameter.floorId}}/desk-bookings' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Item',
				value: 'getItem',
				action: 'Get an inventory item',
				description: 'Read one inventory item',
				routing: {
					request: { method: 'GET', url: '=/inventory-items/{{$parameter.itemId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Items',
				value: 'getItems',
				action: 'Get many inventory items',
				description: 'Every item on a floor the token owner sees',
				routing: {
					request: { method: 'GET', url: '/inventory-items' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many buildings',
				description: 'Every building the token owner sees, with its floors',
				routing: {
					request: { method: 'GET', url: '/buildings' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get My Bookings',
				value: 'getMyBookings',
				action: 'Get my place bookings',
				description: "The token owner's bookings from today on",
				routing: {
					request: { method: 'GET', url: '/desk-bookings/mine' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'getAll',
	},

	{
		displayName:
			'Reading needs the buildings:read scope, booking and checking in desks:write, deleting items inventory:write.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['getAll', 'book'] } },
	},

	ulidField('Building ID', 'buildingId', R, ['get'], 'The building to read.'),
	ulidField('Floor ID', 'floorId', R, ['getFloor', 'getFloorBookings'], 'The floor to read.'),
	ulidField(
		'Item ID',
		'itemId',
		R,
		['getItem', 'deleteItem', 'book', 'cancelBooking', 'checkIn'],
		'The inventory item (desk, parking space, locker …).',
	),

	{
		displayName: 'Day',
		name: 'date',
		type: 'dateTime',
		default: '',
		description: 'The day to list. Default: today.',
		displayOptions: { show: { ...show, operation: ['getFloorBookings'] } },
		routing: { request: { qs: { date: DAY } } },
	},

	{
		displayName: 'Slot',
		name: 'slot',
		type: 'options',
		default: 'day',
		options: SLOT_OPTIONS,
		displayOptions: { show: { ...show, operation: ['book'] } },
		routing: { request: { body: { slot: '={{ $value }}' } } },
	},
	{
		displayName: 'Days',
		name: 'dates',
		type: 'string',
		required: true,
		default: '',
		placeholder: '2026-12-14,2026-12-15',
		description: 'Comma-separated days as YYYY-MM-DD, up to 31. Several days form a series.',
		displayOptions: { show: { ...show, operation: ['book'] } },
		routing: {
			request: {
				body: {
					dates:
						"={{ (Array.isArray($value) ? $value : String($value).split(',')).map((d) => String(d).trim()).filter((d) => d !== '') }}",
				},
			},
		},
	},

	{
		displayName: 'Cancel',
		name: 'cancelMode',
		type: 'options',
		default: 'day',
		options: [
			{ name: 'One Day', value: 'day' },
			{ name: 'Rest of a Series', value: 'series' },
		],
		displayOptions: { show: { ...show, operation: ['cancelBooking'] } },
	},
	{
		displayName: 'Day',
		name: 'cancelDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: { ...show, operation: ['cancelBooking'], cancelMode: ['day'] } },
		routing: { request: { qs: { date: DAY } } },
	},
	{
		displayName: 'Slot',
		name: 'cancelSlot',
		type: 'options',
		default: 'day',
		options: SLOT_OPTIONS,
		displayOptions: { show: { ...show, operation: ['cancelBooking'], cancelMode: ['day'] } },
		routing: { request: { qs: { slot: '={{ $value }}' } } },
	},
	{
		displayName: 'Series ID',
		name: 'series',
		type: 'string',
		required: true,
		default: '',
		description: 'The series from Get My Bookings',
		displayOptions: { show: { ...show, operation: ['cancelBooking'], cancelMode: ['series'] } },
		routing: { request: { qs: { series: '={{ $value }}' } } },
	},
	{
		displayName: 'For User ID',
		name: 'userId',
		type: 'string',
		default: '',
		description: 'Room managers only: book or cancel for a colleague',
		displayOptions: { show: { ...show, operation: ['book', 'cancelBooking'] } },
		routing: {
			request: {
				body: { user_id: '={{ $parameter.operation === "book" && $value ? $value : undefined }}' },
				qs: {
					user_id: '={{ $parameter.operation === "cancelBooking" && $value ? $value : undefined }}',
				},
			},
		},
	},

	{
		displayName: 'Filters',
		name: 'itemFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getItems'] } },
		options: [
			{
				displayName: 'Bookable',
				name: 'bookable',
				type: 'boolean',
				default: true,
				routing: { request: { qs: { bookable: '={{ $value ? "true" : "false" }}' } } },
			},
			{
				displayName: 'Building ID',
				name: 'building',
				type: 'string',
				default: '',
				routing: { request: { qs: { building: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Floor ID',
				name: 'floor',
				type: 'string',
				default: '',
				routing: { request: { qs: { floor: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Kind',
				name: 'kind',
				type: 'options',
				default: 'workplace',
				options: KIND_OPTIONS,
				routing: { request: { qs: { kind: '={{ $value }}' } } },
			},
		],
	},

	...returnAll(R, 'getItems'),
];
