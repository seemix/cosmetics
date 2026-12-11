import axios from 'axios';

type ApiErrorResponse = {
	errors?: { message: string }[];
	error?: string;
};

export type StockIssue = {
	product: string;
	requested: number;
	/** Rounded down to a multiple of 5 (min 1 while in stock); only for signed-in users. */
	available?: number;
};

type InsufficientStockResponse = {
	code?: string;
	items?: StockIssue[];
};

/** Items from a 409 INSUFFICIENT_STOCK order response, or null for any other error. */
export function getStockIssues(error: unknown): StockIssue[] | null {
	if (
		axios.isAxiosError<InsufficientStockResponse>(error) &&
		error.response?.status === 409 &&
		error.response.data?.code === 'INSUFFICIENT_STOCK'
	) {
		return error.response.data.items ?? [];
	}
	return null;
}

/** Why an order was rejected because of its delivery address. */
export type ShippingIssue =
	| { kind: 'invalid'; fields: string[] }
	| { kind: 'notFound' };

type ShippingErrorResponse = { code?: string; fields?: string[] };

/**
 * 400 INVALID_SHIPPING_ADDRESS (with the field paths) or 404 ADDRESS_NOT_FOUND
 * from `POST /orders/create`; null for any other error.
 */
export function getShippingIssue(error: unknown): ShippingIssue | null {
	if (!axios.isAxiosError<ShippingErrorResponse>(error)) return null;
	const { status, data } = error.response ?? {};
	if (status === 400 && data?.code === 'INVALID_SHIPPING_ADDRESS') {
		return { kind: 'invalid', fields: data.fields ?? [] };
	}
	if (status === 404 && data?.code === 'ADDRESS_NOT_FOUND') {
		return { kind: 'notFound' };
	}
	return null;
}

export function getErrorMessage(error: unknown): string {
	if (axios.isAxiosError<ApiErrorResponse>(error)) {
		return (
			error.response?.data?.errors?.[0]?.message ??
			error.response?.data?.error ??
			'Unknown error'
		);
	}
	return 'Unknown error';
}
