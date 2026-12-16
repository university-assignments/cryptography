import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { presetFor } from '@/data/variants';
import { photosOf3 } from '@/data/work-3/photos';
import { VARIANTS_3 } from '@/data/work-3/variants';
import { findWork, workKey } from '@/data/works';
import { rsaKey, rsaTransform } from '../rsa';

const RSA: Record<number, [string, string]> = {
	1: [ 'АЛРБЩЖОУ', 'СЕХМЕТ' ],
	2: [ 'ЬГБИЧИТА', 'ГОЛЕМ' ],
	3: [ 'ЫЩЬТГЕАЛ', 'ЭКСИХЕЙР' ],
	4: [ 'ЭУОЫУЩЖ', 'КТУЛХУ' ],
	5: [ 'ХГББЪЖ', 'БУРИВУХ' ],
	6: [ 'БЩЗПДК', 'ГОРТХАУР' ],
};

describe('КР3', () =>
{
	it('отдельный код доступа и нумерация в двух частях', () =>
	{
		const work = findWork(3)!;

		expect(workKey(work)).toBe('work-3');
		expect(work.access).toBe(createHash('md5').update('work-3').
			digest('hex'));
		expect(work.variants).toBe(VARIANTS_3.length);
		expect(work.tasks.map((t) => [ t.part, t.number ])).toEqual([[ 1, 1 ], [ 2, 1 ], [ 2, 2 ], [ 2, 3 ]]);
		expect(presetFor(3, 'custom')).toBeUndefined();
		expect(presetFor(3, '7')).toBeUndefined();
		expect(photosOf3(7)).toEqual([]);
	});

	it('RSA отвергает неверные параметры и буквы вне алфавита', () =>
	{
		for (const n of [ 32, 37, 45, 49, 1e12 ]) expect(rsaKey(n, 7).ok).toBe(false);
		for (const e of [ 1, 1.5, 5, 20 ]) expect(rsaKey(33, e).ok).toBe(false);
		for (const x of [ 'A', '-2', '33', 'Б5', '' ]) expect(rsaTransform(x, 7, 33).ok).toBe(false);
	});

	it('RSA не подменяет остаток вне алфавита буквой', () =>
	{
		const key = rsaKey(55, 3);

		if (!key.ok) throw new Error(key.error);
		const outside = rsaTransform('М', key.e, key.n);

		if (!outside.ok) throw new Error(outside.error);
		expect(outside.text).toBeNull();
		expect(rsaTransform(outside.result.join(','), key.d, key.n)).toMatchObject({ text: 'М' });
	});
});

describe.each(VARIANTS_3)('КР3, вариант $id', ({ id, rsa }) =>
{
	it('RSA совпадает с тетрадью в обоих направлениях', () =>
	{
		const key = rsaKey(rsa.n, rsa.e);

		if (!key.ok) throw new Error(key.error);
		expect(key.phi).toBe(20);
		expect(key.d * rsa.e % key.phi).toBe(1);
		const [ cipher, plain ] = RSA[id]!;

		expect(rsaTransform(rsa.encrypt, key.e, key.n)).toMatchObject({ text: cipher });
		expect(rsaTransform(rsa.decrypt, key.d, key.n)).toMatchObject({ text: plain });
	});

	it('галереи содержат все файлы и ведут к своим заданиям', () =>
	{
		const parts = photosOf3(id);

		expect(parts.map((part) => part.photos.length)).toEqual([ 2, 6 ]);
		expect(presetFor(3, String(id))).toBe(VARIANTS_3[id - 1]);
		const notebook = parts[1]!.photos;

		expect(notebook[5]!.note).toMatchObject({
			kind: id === 2
				? 'error'
				: 'incomplete',
			to: `/work/3/variant/${id}/task/4#decrypt`,
		});
		if (id === 2) expect(notebook[5]!.note!.text).toContain('J*G*DRHO');
		expect(Boolean(notebook[2]!.original)).toBe(id <= 2);
		expect(Boolean(notebook[4]!.note)).toBe(id === 4);
		expect(Boolean(parts[0]!.photos[1]!.note)).toBe(id === 5);

		for (const photo of parts.flatMap((part) => part.photos))
		{
			for (const url of [ photo.src, photo.thumb, photo.original?.src ])
			{
				if (!url) continue;

				const path = resolve('public', url.slice(import.meta.env.BASE_URL.length));

				expect(existsSync(path), path).toBe(true);
			}
		}
	});
});
