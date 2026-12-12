import type { ComponentProps } from 'react';
import { MdOutlineCheckBox } from 'react-icons/md';

type Props = Omit<ComponentProps<'input'>, 'type' | 'checked'> & {
	label: string;
	checked: boolean;
	invalid?: boolean;
};

const tileClass = (checked: boolean, invalid: boolean) =>
	`w-full h-full border p-3 text-sm transition-all duration-300 flex items-center justify-center text-center relative ${
		invalid
			? 'border-red-500 bg-red-50'
			: checked
				? 'border-black text-black'
				: 'bg-transparent border-gray-300 text-gray-600 hover:text-[var(--main)] hover:border-[var(--main)]'
	}`;

/** A radio button drawn as a tile; `checked` only drives the look, the form owns the value. */
export default function ChoiceTile({
	label,
	checked,
	invalid = false,
	...input
}: Props) {
	return (
		<label className={'w-full cursor-pointer'}>
			<input {...input} type={'radio'} className={'sr-only'} />
			<div className={tileClass(checked, invalid)}>
				<span className={'text-xs'}>{label}</span>
				{checked && (
					<MdOutlineCheckBox
						size={20}
						className={'ml-2 absolute top-1 right-0 w-8'}
					/>
				)}
			</div>
		</label>
	);
}
