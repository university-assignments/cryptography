import type { Photo, PhotoNote } from '@/data/photos';
import { findVariant4 } from './variants';

export function photosOf4 (variant: number): Photo[]
{
	if (!findVariant4(variant)) return [];

	const base = `${import.meta.env.BASE_URL}photos/work-4/v${variant}`;
	const task = `/work/4/variant/${variant}/task`;

	function page (file: string, caption: string, note?: PhotoNote): Photo
	{
		const sheet = file === 'sheet';

		return {
			src: `${base}/${file}.webp`,
			thumb: `${base}/${file}.thumb.webp`,
			width: sheet
				? 880
				: 960,
			height: sheet
				? 540
				: 1280,
			caption,
			note,
		};
	}

	const roots = 'В тетради корни записаны сразу. В конспекте практики показан расчёт через дискриминант.';
	const pages = [
		page('sheet', `Вариант ${variant} · Условие №2 внизу`),
		page('p1', 'Стр. 1 · Задание 2. Матрицы H и AH'),
		page('p2', 'Стр. 2 · Шифрование и расшифровка', variant === 2 || variant === 4
			? {
				kind: 'incomplete',
				text: 'Пропущены суммы при вычислении Z.' + (variant === 4
					? ' Для корней уравнения 3x² + 1 = 0 нужно показать переход к x² ≡ 4 (mod 13).'
					: ''),
				to: `${task}/2#decrypt`,
			}
			: undefined),
		page('p3', variant === 1
			? 'Стр. 3 · Вектор ошибок'
			: 'Стр. 3 · Вектор ошибок и проверка', variant === 4
			? undefined
			: {
				kind: 'incomplete',
				text: roots,
				to: `${task}/2#decrypt`,
			}),
	];

	if (variant === 1) pages.push(page('p4', 'Стр. 4 · Ответ и проверка'));

	return pages;
}
