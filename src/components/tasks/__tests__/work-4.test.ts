import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import { presetFor } from '@/data/variants';
import { photosOf4 } from '@/data/work-4/photos';
import { VARIANTS_4 } from '@/data/work-4/variants';
import { findWork, workKey } from '@/data/works';
import NiederreiterTask from '../NiederreiterTask.vue';

describe('КР4', () =>
{
	it('сохраняет номер задания с листа и отдельный код доступа', () =>
	{
		const work = findWork(4)!;

		expect(workKey(work)).toBe('work-4');
		expect(work.access).toBe(createHash('md5').update('work-4').
			digest('hex'));
		expect(work.tasks.map(({ id }) => id)).toEqual([ 2 ]);
		expect(work.variants).toBe(VARIANTS_4.length);
		expect(presetFor(4, 'custom')).toBeUndefined();
		expect(photosOf4(7)).toEqual([]);
	});

	it.each(VARIANTS_4)('вариант $id содержит условие и все страницы тетради', ({ id }) =>
	{
		const photos = photosOf4(id);

		expect(photos).toHaveLength(id === 1
			? 5
			: 4);
		for (const [ i, photo ] of photos.entries())
		{
			const file = i
				? `p${i}`
				: 'sheet';

			expect(photo.src).toContain(`/photos/work-4/v${id}/${file}.webp`);
			for (const url of [ photo.src, photo.thumb ])
			{
				const path = resolve('public', url.slice(import.meta.env.BASE_URL.length));

				expect(existsSync(path), path).toBe(true);
			}
			if (photo.note) expect(photo.note.to).toBe(`/work/4/variant/${id}/task/2#decrypt`);
		}
	});

	it.each(VARIANTS_4)('вариант $id выводит вычисления из конспекта без ошибок KaTeX', async ({ id }) =>
	{
		const app = createSSRApp(NiederreiterTask, { preset: presetFor(4, String(id)) });

		app.use(createRouter({ history: createMemoryHistory(), routes: [] }));
		const html = await renderToString(app);

		expect(html).not.toContain('katex-error');
		expect(html).not.toContain('undefined');
		expect(html).toContain('id="decrypt"');
		expect(html).toContain('Проверка');
		const tex = Array.from(html.matchAll(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/gu), (match) => match[1]).join(' ').
			replace(/&#(?:39|x27);/gu, '\'');

		for (const formula of [ '\\beta^{12}=1', 'AH=', 'H\'=', 'Z=A^{-1}Y^t', 'D=b^2-4ac', '\\gamma_', 'X=\\sigma(e)' ])
		{
			expect(tex.includes(formula), formula).toBe(true);
		}
	});
});
