import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import { presetFor } from '@/data/variants';
import { photosOf4 } from '@/data/work-4/photos';
import { VARIANTS_4, type Variant4Preset } from '@/data/work-4/variants';
import { findWork, workKey } from '@/data/works';
import NiederreiterTask from '../NiederreiterTask.vue';

async function renderFormulas (preset: Variant4Preset)
{
	const app = createSSRApp(NiederreiterTask, { preset });

	app.use(createRouter({ history: createMemoryHistory(), routes: [] }));
	const html = await renderToString(app);

	expect(html).not.toContain('katex-error');
	expect(html).not.toContain('undefined');
	expect(html).toContain('id="decrypt"');
	expect(html).toContain('Проверка');

	return Array.from(html.matchAll(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/gu), (match) => match[1]).join(' ').
		replace(/&#(?:39|x27);/gu, '\'');
}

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

	it.each(VARIANTS_4)('вариант $id выводит вычисления из конспекта без ошибок KaTeX', async (preset) =>
	{
		expect(presetFor(4, String(preset.id))).toBe(preset);
		const tex = await renderFormulas(preset);

		for (const formula of [ '\\beta^{12}=1', 'AH=', 'H\'=', 'Z=A^{-1}Y^t', 'f(x)=\\tau_2 x^2+\\tau_1 x+1', '\\gamma_', 'X=\\sigma(e)' ])
		{
			expect(tex.includes(formula), formula).toBe(true);
		}
		if (preset.id !== 4)
		{
			expect(tex).toContain('D=b^2-4ac');
			expect(tex).toContain('\\Delta_{1}=');

			return;
		}

		expect(tex).not.toContain('D=b^2-4ac');
		expect(tex).not.toContain('\\Delta');
		expect(tex).toContain('7\\tau_2=-5');
		expect(tex).toContain('\\tau_2\\equiv 8\\cdot 2=16\\equiv 3');
		expect(tex).toContain('3x^2+0x+1=3x^{2}+1');
		expect(tex).toContain('x^2\\equiv 12\\cdot 9\\equiv 4');
		expect(tex).toContain('x_1=-2\\equiv 11,\\quad x_2=2');
		expect(tex).toContain('6(C_1-C_2)=0');
		expect(tex).toContain('20C_1\\equiv 7');
		expect(tex).toContain('C_1=C_2=1');
	});

	it('выбирает способ решения по синдрому при изменении Y', async () =>
	{
		const preset = VARIANTS_4[3]!;
		const withCipher = (decrypt: string) => renderFormulas({ ...preset, primitive: { ...preset.primitive, decrypt } });
		const scaled = await withCipher('0,5,10,10');

		expect(scaled).toContain('C_1=C_2=2');
		expect(scaled).not.toContain('\\Delta');
		expect(await withCipher('1,11,9,1')).toContain('D=b^2-4ac');
	});
});
