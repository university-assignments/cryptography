export interface Variant3Preset
{
	id: number;
	feistel: { formula: number; k1: number; k2: number; encrypt: string; decrypt: string };
	rsa: { n: number; e: number; encrypt: string; decrypt: string };
	knapsack: { b: string; n: number; c: number; encrypt: string; decrypt: string };
	elgamal: { p: number; alpha: number; beta: number; randomizers: string; encrypt: string; decrypt: string };
}

const BAG = { b: '800,2000,12800,201,2,4', n: 19999, c: 200 };

/** Условия с двух листов. Номер функции Фейстеля соответствует варианту на листе. */
export const VARIANTS_3: Variant3Preset[] = [
	{
		id: 1,
		feistel: { formula: 1, k1: 17, k2: 22, encrypt: 'КОРОВА', decrypt: 'ЙУЫХЖС' },
		rsa: { n: 33, e: 7, encrypt: 'АЛЬБУМИН', decrypt: 'ЁНХЖНМ' },
		knapsack: { ...BAG, encrypt: 'TIME', decrypt: '13801,15604,14804,2000' },
		elgamal: { p: 29, alpha: 8, beta: 4, randomizers: '6,8,3,5', encrypt: 'HUND', decrypt: 'RLGGTYUR' },
	},
	{
		id: 2,
		feistel: { formula: 2, k1: 15, k2: 13, encrypt: 'ЛИСИЦА', decrypt: 'ЪФЛВОЦ' },
		rsa: { n: 33, e: 3, encrypt: 'РИБОСОМА', decrypt: 'ЪИЛЩТ' },
		knapsack: { ...BAG, encrypt: 'BAUM', decrypt: '12804,12800,802,2800' },
		elgamal: { p: 29, alpha: 2, beta: 3, randomizers: '2,4,7,6', encrypt: 'SIDE', decrypt: 'I*G*DRHO' },
	},
	{
		id: 3,
		feistel: { formula: 3, k1: 10, k2: 20, encrypt: 'ТЕРМОС', decrypt: 'ЫЕЫЧЩЁ' },
		rsa: { n: 33, e: 3, encrypt: 'ТЕРМИНАЛ', decrypt: 'ЁКЧГХЩЙЬ' },
		knapsack: { ...BAG, encrypt: 'LONG', decrypt: '2203,800,13604,6' },
		elgamal: { p: 29, alpha: 3, beta: 4, randomizers: '2,8,7,3', encrypt: 'MOON', decrypt: 'LMJGVXJL' },
	},
	{
		id: 4,
		feistel: { formula: 4, k1: 7, k2: 21, encrypt: 'БУБЛИК', decrypt: 'АЩТОЮН' },
		rsa: { n: 33, e: 9, encrypt: 'СЕГМЕНТ', decrypt: 'КЖЕЛХЕ' },
		knapsack: { ...BAG, encrypt: 'KING', decrypt: '2203,15602,13604,205' },
		elgamal: { p: 29, alpha: 8, beta: 17, randomizers: '6,4,2,7', encrypt: 'WOOL', decrypt: 'GH*KTJUN' },
	},
	{
		id: 5,
		feistel: { formula: 5, k1: 18, k2: 5, encrypt: 'БУРДЮК', decrypt: 'КТЯЖЙП' },
		rsa: { n: 33, e: 9, encrypt: 'ХОББИТ', decrypt: 'БЕВЪРЕХ' },
		knapsack: { ...BAG, encrypt: 'SIZE', decrypt: '2,2002,12804,806' },
		elgamal: { p: 29, alpha: 2, beta: 9, randomizers: '5,4,3,6', encrypt: 'TOWN', decrypt: 'MW*HSWIQ' },
	},
	{
		id: 6,
		feistel: { formula: 6, k1: 13, k2: 27, encrypt: 'ГОРБУН', decrypt: 'ЧРНЛКГ' },
		rsa: { n: 33, e: 7, encrypt: 'БУРДЮК', decrypt: 'ИЪЗМХАЩЗ' },
		knapsack: { ...BAG, encrypt: 'BEST', decrypt: '13007,2004,13600,2804' },
		elgamal: { p: 29, alpha: 3, beta: 11, randomizers: '7,8,3,2', encrypt: 'BERG', decrypt: 'HZFBQH+O' },
	},
];

export function findVariant3 (id: number): Variant3Preset | undefined
{
	return VARIANTS_3.find((v) => v.id === id);
}
