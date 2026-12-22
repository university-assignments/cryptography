interface PrimitiveInput
{
	q: number;
	beta: number;
	decrypt: string;
	matrix: string;
	sigma: string;
	encrypt: string;
}

export interface Variant4Preset
{
	id: number;
	primitive: PrimitiveInput;
}

const PRIMITIVE = { q: 13, beta: 2 };

/** В тетради разобрано второе задание каждого варианта. */
export const VARIANTS_4: Variant4Preset[] = [
	{
		id: 1,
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
