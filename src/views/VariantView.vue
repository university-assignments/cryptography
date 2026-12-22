<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import PhotoGallery from '@/components/PhotoGallery.vue';
import TexMath from '@/components/TexMath.vue';
import type { Photo } from '@/data/photos';
import { presetFor } from '@/data/variants';
import { photosOf } from '@/data/work-1/photos';
import type { VariantPreset } from '@/data/work-1/variants';
import { ISSUED_TASK_NUMBERS, issuedSheetOf, photosOf2 } from '@/data/work-2/photos';
import {
	type Variant2Preset,
	parseCoefs,
	parseList,
} from '@/data/work-2/variants';
import { photosOf3 } from '@/data/work-3/photos';
import type { Variant3Preset } from '@/data/work-3/variants';
import { photosOf4 } from '@/data/work-4/photos';
import type { Variant4Preset } from '@/data/work-4/variants';
import {
	type TaskDef,
	CUSTOM_VARIANT,
	findWork,
	taskLabel,
} from '@/data/works';
import { findFieldPoly, maskTex, parseElement } from '@/lib/gf16';
import { recurrenceTex } from '@/lib/lrs-format';

const props = defineProps<{ work: string; variant: string }>();
const work = computed(() => findWork(Number(props.work)));
const isCustom = computed(() => props.variant === CUSTOM_VARIANT);
const preset = computed(() => presetFor(Number(props.work), props.variant));
const found = computed(() => isCustom.value || Boolean(preset.value));
const issuedSheet = computed(() => work.value?.id === 2 && preset.value && issuedSheetOf(preset.value.id));

interface Group
{

	/** Номер части; 0 — работа без частей. */
	part: number;
	title: string;
	tasks: TaskDef[];
	photos: Photo[];
}

/** Задания и фото по частям: у каждой части свой лист заданий и своя тетрадь. */
const groups = computed<Group[]>(() =>
{
	if (!work.value) return [];

	const number = Number(props.variant);

	if (!work.value.parts)
	{
		const gallery = work.value.id === 4
			? photosOf4
			: photosOf;

		return [
			{
				part: 0,
				title: '',
				tasks: work.value.tasks,
				photos: isCustom.value
					? []
					: gallery(number),
			},
		];
	}

	const byPart = work.value.id === 3
		? photosOf3
		: photosOf2;
	const photos = isCustom.value
		? []
		: byPart(number);

	return work.value.parts.map((part) => ({
		part: part.id,
		title: part.title,
		tasks: work.value!.tasks.filter((task) => task.part === part.id),
		photos: photos.find((item) => item.part === part.id)?.photos ?? [],
	}));
});

function summary (task: TaskDef, p: VariantPreset | Variant3Preset | Variant4Preset): string
{
	if ('primitive' in p) return `q = ${p.primitive.q}, d = 5, β = ${p.primitive.beta} · Y = (${p.primitive.decrypt})`;

	if ('feistel' in p)
	{
		switch (task.slug)
		{
			case 'feistel':
				return `k₁ = ${p.feistel.k1}, k₂ = ${p.feistel.k2} · ${p.feistel.encrypt} · ${p.feistel.decrypt}`;
			case 'rsa':
				return `n = ${p.rsa.n}, e = ${p.rsa.e} · ${p.rsa.encrypt} · ${p.rsa.decrypt}`;
			case 'knapsack':
				return `${p.knapsack.encrypt} · ${p.knapsack.decrypt}`;
			case 'elgamal':
				return `(${p.elgamal.p}, ${p.elgamal.alpha}, ${p.elgamal.beta}) · ${p.elgamal.encrypt} · ${p.elgamal.decrypt}`;
			default:
				return task.subtitle;
		}
	}

	switch (task.slug)
	{
		case 'hill':
			return `${p.hill.encrypt} · ${p.hill.decrypt}`;
		case 'square':
			return `${p.square.encrypt} · ${p.square.decrypt}`;
		case 'vigenere':
			return `K = ${p.vigenere.key} · ${p.vigenere.encrypt} · ${p.vigenere.decrypt}`;
		case 'caesar':
			return `Y = ${p.caesar.cipher}`;
		case 'playfair':
			return `K = ${p.playfair.key} · ${p.playfair.decrypt}`;
		default:
			return task.subtitle;
	}
}

/** Краткое условие задания второй работы — формулой. */
function summary2 (task: TaskDef, p: Variant2Preset): { tex: string; text: string }
{
	switch (task.slug)
	{
		case 'lrs-minimal':
			return { tex: `Z_{${p.minimal.p}}:\\ (${parseList(p.minimal.period).join(',')},\\dots)`, text: '' };
		case 'lrs-cipher':
			return { tex: recurrenceTex(parseCoefs(p.stream.coefs)), text: `${p.stream.encrypt} · ${p.stream.decrypt}` };
		case 'field-poly':
		{
			const g = findFieldPoly(p.field.g).mask;

			return { tex: `g(x)=${maskTex(g, 'x')},\\ \\beta=${maskTex(parseElement(p.field.beta, g) ?? 0)}`, text: '' };
		}
		default:
			return { tex: '', text: task.subtitle };
	}
}
</script>

<template>
	<div
		v-if="work && found"
		class="space-y-6"
	>
		<div>
			<p class="text-xs font-medium uppercase tracking-wide text-stone-500">
				{{ work.title }} · {{ work.subtitle }}
			</p>
			<h1 class="text-2xl font-semibold tracking-tight">
				{{ isCustom ? 'Свои данные' : `Вариант ${variant}` }}
			</h1>
		</div>

		<section
			v-if="issuedSheet"
			class="space-y-2"
			aria-labelledby="issued-sheet-title"
		>
			<h2
				id="issued-sheet-title"
				class="step-title"
			>
				Выданный лист заданий
			</h2>
			<PhotoGallery
				:photos="[issuedSheet.photo]"
				gallery-id="issued-sheet"
				wide
			/>
			<p
				v-if="issuedSheet.detail"
				class="hint"
			>
				{{ issuedSheet.detail }}
			</p>
		</section>

		<div
			v-for="group in groups"
			:key="group.part"
			class="space-y-4"
		>
			<h2
				v-if="group.title"
				class="border-b border-stone-200 pb-1 text-lg font-semibold dark:border-stone-800"
			>
				{{ group.title }}
			</h2>

			<section class="grid gap-3" :class="{ 'sm:grid-cols-2': work.id !== 4 }">
				<RouterLink
					v-for="task in group.tasks"
					:key="task.id"
					:to="`/work/${work.id}/variant/${variant}/task/${task.id}`"
					class="card transition hover:border-amber-400 hover:shadow-md"
				>
					<p class="text-xs font-medium uppercase tracking-wide text-stone-500">
						{{ group.part ? `Задание ${task.number}` : taskLabel(task) }}<span v-if="issuedSheet"> · № {{ ISSUED_TASK_NUMBERS[task.id] }} на листе</span>
					</p>
					<h3 class="mt-1 font-semibold">
						{{ task.title }}
					</h3>
					<p
						v-if="preset && !('minimal' in preset)"
						class="seq mt-2 text-stone-600 dark:text-stone-400"
					>
						{{ summary(task, preset) }}
					</p>
					<div
						v-else-if="preset"
						class="mt-2 space-y-1 text-stone-600 dark:text-stone-400"
					>
						<p
							v-if="summary2(task, preset).tex"
							class="overflow-x-auto text-sm"
						>
							<TexMath :tex="summary2(task, preset).tex" />
						</p>
						<p
							v-if="summary2(task, preset).text"
							class="seq"
						>
							{{ summary2(task, preset).text }}
						</p>
					</div>
					<p
						v-else
						class="hint mt-2"
					>
						{{ task.subtitle }}
					</p>
				</RouterLink>
			</section>

			<section
				v-if="group.photos.length"
				class="space-y-2"
			>
				<h3 class="step-title">
					Условие и тетрадь
				</h3>
				<p v-if="work.id === 4" class="hint">
					На фото два задания. Здесь разобрано №2, как в тетради.
				</p>
				<PhotoGallery
					:key="`${work.id}-${variant}-${group.part}`"
					:photos="group.photos"
					:gallery-id="`variant-${variant}-part-${group.part}`"
				/>
			</section>
		</div>
	</div>
	<p
		v-else
		class="error"
	>
		Такого варианта нет.
	</p>
</template>
