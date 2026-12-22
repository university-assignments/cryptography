export interface KeyInput
{
	q: number;
	n: number;
	matrix: string;
	sigma: string;
	encrypt: string;
}

export interface Variant4Preset
{
	id: number;
	bch: KeyInput;
	primitive: KeyInput & { beta: number; decrypt: string };
}

const PRIMITIVE = { q: 13, n: 12, beta: 2 };

/** На листе в №1 вариантов 1 и 3 есть позиция 13 при n = 12. Сохраняем исходную запись. */
export const VARIANTS_4: Variant4Preset[] = [
	{
		id: 1,
		bch: {
			q: 5,
			n: 12,
			matrix: '1 2 3 0;0 2 1 0;0 0 3 2;0 0 0 4',
			sigma: '(1,3,5,7,9)(2,6,4,12)(1,4,8,9,13,7,10)',
			encrypt: '0,0,3,0,0,0,4,0,0,0,0,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 2 0 0;0 1 2 0;0 0 1 2;0 0 0 1',
			sigma: '(1,2,3,4)(5,6,7,9,11,12)',
			encrypt: '0,5,0,0,3,0,0,0,0,0,0,0',
			decrypt: '12,4,9,2',
		},
	},
	{
		id: 2,
		bch: {
			q: 7,
			n: 16,
			matrix: '5 0 3 1;0 3 0 6;0 0 4 5;0 0 0 3',
			sigma: '(1,3,5,7,9,15)(2,6,4,12,13)(1,4,8,9,13,16,7,10)',
			encrypt: '0,0,0,6,0,0,0,0,0,5,0,0,0,0,0,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 0 3 0;0 1 4 0;0 0 1 3;0 0 0 1',
			sigma: '(1,2,3,4,7)(5,6,8,9,11,12)',
			encrypt: '0,0,0,0,7,0,0,0,6,0,0,0',
			decrypt: '0,12,7,2',
		},
	},
	{
		id: 3,
		bch: {
			q: 7,
			n: 12,
			matrix: '4 6 3 0;0 3 2 0;0 0 4 2;0 0 0 5',
			sigma: '(1,3,5,8,7,9)(2,3,6,4,12)(1,4,11,8,9,13,7,10)',
			encrypt: '0,0,0,0,6,0,3,0,0,0,0,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 0 0 0;4 1 0 0;0 3 1 0;6 0 0 1',
			sigma: '(1,2,3,6)(5,7,9,11,12,8)',
			encrypt: '0,0,0,0,0,0,4,0,0,9,0,0',
			decrypt: '9,3,8,7',
		},
	},
	{
		id: 4,
		bch: {
			q: 7,
			n: 8,
			matrix: '4 5 3 0;0 3 1 0;0 0 3 5;0 0 0 2',
			sigma: '(1,3,5,7,4)(2,6,4)(1,4,8,5,7)',
			encrypt: '0,0,3,6,0,0,0,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 0 5 0;0 1 2 3;0 0 1 1;0 0 0 1',
			sigma: '(1,2,3)(4,5,6,7,9)(8,11,12)',
			encrypt: '0,7,0,0,0,0,0,0,3,0,0,0',
			decrypt: '0,9,5,5',
		},
	},
	{
		id: 5,
		bch: {
			q: 3,
			n: 13,
			matrix: '1 2 1 0;0 2 1 0;0 0 1 2;0 0 0 2',
			sigma: '(1,13,6,5,7,8)(2,6,4,9,12)(1,4,8,9,11,7,5)',
			encrypt: '0,0,0,2,0,0,0,0,1,0,0,0,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 3 0 1;0 1 0 5;0 0 1 7;0 0 0 1',
			sigma: '(1,2,3,4,5,6,7)(8,9,11,10)',
			encrypt: '0,0,5,0,0,0,10,0,0,0,0,0',
			decrypt: '7,4,3,11',
		},
	},
	{
		id: 6,
		bch: {
			q: 5,
			n: 8,
			matrix: '4 2 3 0;0 2 3 0;0 0 3 4;0 0 0 3',
			sigma: '(1,3,5,7,2)(2,6,4,8)(4,8,5,7,6)',
			encrypt: '0,0,0,4,0,0,3,0',
		},
		primitive: {
			...PRIMITIVE,
			matrix: '1 0 0 0;4 1 0 0;0 3 1 0;1 0 2 1',
			sigma: '(1,2,3,4,8)(5,6,7,9,10,12)',
			encrypt: '0,0,0,0,0,2,0,0,11,0,0,0',
			decrypt: '12,1,11,7',
		},
	},
];

export function findVariant4 (id: number): Variant4Preset | undefined
{
	return VARIANTS_4.find((variant) => variant.id === id);
}
