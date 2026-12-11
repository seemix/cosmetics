'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { isNovaPostUnavailable } from '@/lib/api/addresses';

/** Pause after the last keystroke before searching. */
const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;

type Status = 'short' | 'loading' | 'done' | 'unavailable' | 'error';

type NovaPostAutocompleteProps<T> = {
	id: string;
	label: string;
	value: T | null;
	onChange: (value: T | null) => void;
	/** Must keep its identity between renders (useCallback): a new function starts a new search. */
	search: (q: string, signal: AbortSignal) => Promise<T[]>;
	getKey: (item: T) => string;
	/** Text shown in the input for the chosen item. */
	getLabel: (item: T) => string;
	renderOption: (item: T) => ReactNode;
	/** Search with an empty query too (the division list returns its first points). */
	searchEmpty?: boolean;
	disabled?: boolean;
	placeholder?: string;
	error?: string;
};

/**
 * Text input with suggestions from a Nova Post directory: search from two characters,
 * debounced, with empty and error states. Typing drops the chosen value until a suggestion is picked.
 */
export default function NovaPostAutocomplete<T>({
	id,
	label,
	value,
	onChange,
	search,
	getKey,
	getLabel,
	renderOption,
	searchEmpty = false,
	disabled = false,
	placeholder,
	error,
}: NovaPostAutocompleteProps<T>) {
	const t = useTranslations('Addresses');
	const listId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const [open, setOpen] = useState(false);
	// null: not editing, the input shows the chosen value.
	const [query, setQuery] = useState<string | null>(null);
	const [items, setItems] = useState<T[]>([]);
	const [status, setStatus] = useState<Status>('short');
	const [active, setActive] = useState(-1);
	const [attempt, setAttempt] = useState(0);

	const q = (query ?? '').trim();

	// biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs the search on retry.
	useEffect(() => {
		if (!open) return;
		if (q.length < MIN_CHARS && !(searchEmpty && q.length === 0)) {
			setItems([]);
			setStatus('short');
			return;
		}

		const controller = new AbortController();
		const timer = setTimeout(
			() => {
				setStatus('loading');
				search(q, controller.signal)
					.then((found) => {
						setItems(found);
						setActive(-1);
						setStatus('done');
					})
					.catch((err) => {
						if (controller.signal.aborted) return;
						setItems([]);
						setStatus(isNovaPostUnavailable(err) ? 'unavailable' : 'error');
					});
			},
			q.length ? DEBOUNCE_MS : 0,
		);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [open, q, search, searchEmpty, attempt]);

	const close = () => {
		setOpen(false);
		setQuery(null);
		setActive(-1);
	};

	const pick = (item: T) => {
		onChange(item);
		close();
	};

	const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
		if (event.key === 'Escape') {
			close();
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			setOpen(true);
			if (!items.length) return;
			const step = event.key === 'ArrowDown' ? 1 : -1;
			setActive((prev) => (prev + step + items.length) % items.length);
		} else if (event.key === 'Enter' && open && active >= 0 && items[active]) {
			event.preventDefault();
			pick(items[active]);
		}
	};

	// Closes when the focus leaves the field and its list (Tab, a click elsewhere).
	const onBlur = (event: React.FocusEvent) => {
		if (!rootRef.current?.contains(event.relatedTarget)) close();
	};

	const shownText = query ?? (value ? getLabel(value) : '');

	return (
		<div className={'relative'} ref={rootRef}>
			<label
				htmlFor={id}
				className={'block text-xs font-medium tracking-wider'}
			>
				{label}
			</label>
			<input
				ref={inputRef}
				id={id}
				type={'text'}
				role={'combobox'}
				autoComplete={'off'}
				aria-expanded={open}
				aria-controls={listId}
				aria-autocomplete={'list'}
				aria-activedescendant={
					open && active >= 0 ? `${listId}-${active}` : undefined
				}
				aria-invalid={Boolean(error)}
				disabled={disabled}
				placeholder={placeholder}
				value={shownText}
				onFocus={() => setOpen(true)}
				onClick={() => setOpen(true)}
				onChange={(event) => {
					setQuery(event.target.value);
					setOpen(true);
					if (value) onChange(null);
				}}
				onKeyDown={onKeyDown}
				onBlur={onBlur}
				className={`mt-1 w-full border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1
                            focus:ring-black text-sm transition-all disabled:bg-gray-100 disabled:cursor-not-allowed
                            ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
			/>

			{open && !disabled && (
				<div
					className={
						'absolute left-0 right-0 z-20 mt-1 max-h-72 overflow-y-auto border border-gray-200 bg-white shadow-md text-sm'
					}
				>
					{status === 'short' && (
						<p className={'px-3 py-2 text-gray-500'}>{t('typeToSearch')}</p>
					)}
					{status === 'loading' && (
						<p className={'px-3 py-2 text-gray-500'}>{t('searching')}</p>
					)}
					{status === 'done' && items.length === 0 && (
						<p className={'px-3 py-2 text-gray-500'}>{t('nothingFound')}</p>
					)}
					{(status === 'unavailable' || status === 'error') && (
						<div
							className={'flex items-center justify-between gap-2 px-3 py-2'}
						>
							<span className={'text-red-600'}>
								{t(
									status === 'unavailable'
										? 'novaPostUnavailable'
										: 'loadFailed',
								)}
							</span>
							<button
								type={'button'}
								// The button disappears while searching: the focus goes back to the input.
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => {
									setAttempt((n) => n + 1);
									inputRef.current?.focus();
								}}
								onBlur={onBlur}
								className={
									'simple-button shrink-0 underline cursor-pointer hover:text-[var(--main)]'
								}
							>
								{t('retry')}
							</button>
						</div>
					)}
					{status === 'done' && items.length > 0 && (
						<div id={listId} role={'listbox'}>
							{items.map((item, index) => (
								// biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard is handled by the combobox input (arrows, Enter).
								<div
									key={getKey(item)}
									id={`${listId}-${index}`}
									role={'option'}
									tabIndex={-1}
									aria-selected={index === active}
									// mousedown keeps the focus in the input, so blur does not close the list first.
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => pick(item)}
									onMouseEnter={() => setActive(index)}
									className={`px-3 py-2 cursor-pointer ${index === active ? 'bg-gray-100' : ''}`}
								>
									{renderOption(item)}
								</div>
							))}
						</div>
					)}
				</div>
			)}

			<div className={'h-5'}>
				{error && <p className={'mt-1 text-xs text-red-600'}>{error}</p>}
			</div>
		</div>
	);
}
