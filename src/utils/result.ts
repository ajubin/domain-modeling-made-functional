export type Failure<E = unknown> = {
	_tag: "Failure";
	error: E
}

export type Success<T = void> = {
	_tag: "Success";
	data: T
}

export type Result<T = void, E = unknown> = Success<T> | Failure<E>

export function ok<T = void>(data: T): Success<T> {
	return {
		_tag: 'Success',
		data
	}
}

export function err<E = unknown>(error: E): Failure<E> {
	return {
		_tag: 'Failure',
		error
	}
}
