import type { PartPhotos, Photo } from '@/data/photos';
import { findVariant3 } from './variants';

const BASE = `${import.meta.env.BASE_URL}photos/work-3`;

/** Размеры отдельных условий после разделения общих листов. */
const SHEETS: Record<number, [[number, number], [number, number]]> = {
	1: [[ 770, 185 ], [ 768, 392 ]],
	2: [[ 766, 190 ], [ 749, 381 ]],
	3: [[ 775, 190 ], [ 709, 361 ]],
	4: [[ 853, 194 ], [ 758, 386 ]],
	5: [[ 854, 199 ], [ 731, 387 ]],
	6: [[ 863, 203 ], [ 751, 371 ]],
};

export function photosOf3 (variant: number): PartPhotos[]
{
	const sheets = SHEETS[variant];
	const preset = findVariant3(variant);

	if (!sheets || !preset) return [];

	const task = (id: number) => `/work/3/variant/${variant}/task/${id}`;

	function photo (part: number, file: string, caption: string, [ width, height ] = [ 960, 1280 ]): Photo
	{
		const path = `${BASE}/v${variant}/sub${part}/${file}`;

		return { src: `${path}.webp`, thumb: `${path}.thumb.webp`, width, height, caption };
	}

	const feistel = photo(1, 'p1', 'Стр. 1 · Фейстель');
	const bag = photo(2, 'p2', 'Стр. 2 · Рюкзак, шифрование');
	const encrypt = photo(2, 'p4', 'Стр. 4 · Эль-Гамаль, шифрование');
	const decrypt = photo(2, 'p5', 'Стр. 5 · Эль-Гамаль, расшифрование');

	if (variant === 1 || variant === 2)
	{
		const other = 3 - variant;

		bag.caption = `Стр. 2 · Фото изменено. Пункт а) для варианта ${variant} (${preset.knapsack.encrypt})`;
		bag.original = {
			src: `${BASE}/v${variant}/sub2/p2.original.webp`,
			caption: `Стр. 2 · Оригинал. Пункт а) для варианта ${other} (${findVariant3(other)!.knapsack.encrypt})`,
		};
	}

	if (variant === 4)
	{
		encrypt.note = {
			text: 'В слове WOOL для буквы L пропущено умножение на 11. Получаем 17⁷ ≡ 12 и 11 · 12 ≡ 16 (mod 29). Последняя пара (17, 16) даёт RQ. Ответ NHHOGPRQ.',
			to: task(4),
		};
	}

	if (variant === 5)
	{
		feistel.note = {
			text: 'В пункте а) вектор верный. Числу 12 соответствует буква Л. Ответ БЛВШЙП.',
			to: task(1),
		};
	}

	decrypt.note = {
		kind: 'incomplete',
		text: 'Ответ верный. На контрольной для каждой пары покажите остаток степени, обратный элемент и умножение по модулю 29. За пропуск шагов могут снизить баллы.',
		to: `${task(4)}#decrypt`,
	};

	if (variant === 2)
	{
		decrypt.note.kind = 'error';
		decrypt.note.text = `На листе ${preset.elgamal.decrypt}. В тетради вместо J* взята пара I*. Первая пара (9, 27) даёт 17, поэтому ответ ROUT. Распишите вычисления для каждой пары полностью.`;
	}

	return [
		{ part: 1, photos: [ photo(1, 'sheet', 'Часть 1 · Условие', sheets[0]), feistel ] },
		{
			part: 2,
			photos: [
				photo(2, 'sheet', 'Часть 2 · Условие', sheets[1]),
				photo(2, 'p1', 'Стр. 1 · RSA'),
				bag,
				photo(2, 'p3', 'Стр. 3 · Рюкзак, расшифрование'),
				encrypt,
				decrypt,
			],
		},
	];
}
