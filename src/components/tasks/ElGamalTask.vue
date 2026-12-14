<script setup lang="ts">
import { computed } from 'vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import type { Variant3Preset } from '@/data/work-3/variants';
import {
	ELGAMAL_MODULUS,
	elGamalDecrypt,
	elGamalEncrypt,
	solveElGamalKey,
} from '@/lib/elgamal';

const props = defineProps<{ preset?: Variant3Preset }>();

const KEYS = [ 'alpha', 'beta', 'r', 'text', 'cipher' ];
const p = computed(() => props.preset?.elgamal.p ?? ELGAMAL_MODULUS);
const alpha = useQueryParam('alpha', () => String(props.preset?.elgamal.alpha ?? ''));
const beta = useQueryParam('beta', () => String(props.preset?.elgamal.beta ?? ''));
const randomizers = useQueryParam('r', () => props.preset?.elgamal.randomizers ?? '');
const text = useQueryParam('text', () => props.preset?.elgamal.encrypt ?? '');
const cipher = useQueryParam('cipher', () => props.preset?.elgamal.decrypt ?? '');

const key = computed(() =>
{
	if (!alpha.value.trim() || !beta.value.trim()) return null;

	return solveElGamalKey({ p: p.value, alpha: Number(alpha.value), beta: Number(beta.value) });
});

const encrypted = computed(() =>
{
	if (!key.value?.ok || !text.value.trim()) return null;

	return elGamalEncrypt(key.value, text.value, randomizers.value);
});

const decrypted = computed(() =>
{
	if (!key.value?.ok || !cipher.value.trim()) return null;

	return elGamalDecrypt(key.value, cipher.value);
});
</script>

<template>
	<div class="space-y-4">
		<section class="card grid grid-cols-2 gap-3 sm:grid-cols-4">
			<FieldText
				v-model="alpha"
				label="Основание α"
				placeholder="2"
				plain
			/>
			<FieldText
				v-model="beta"
				label="Число β"
				placeholder="3"
				plain
			/>
			<FieldText
				v-model="randomizers"
				class="col-span-2"
				label="Рандомизаторы r"
				placeholder="2,4,7,6"
				hint="По одному числу на символ, через запятую"
				plain
			/>
			<FieldText
				v-model="text"
				class="col-span-2"
				label="а) Зашифровать"
				placeholder="SIDE"
			/>
			<FieldText
				v-model="cipher"
				class="col-span-2"
				label="б) Расшифровать"
				placeholder="I*G*DRHO"
			/>
			<ResetButton
				class="col-span-full justify-self-start"
				:keys="KEYS"
			/>
		</section>

		<TaskStatement>
			Дана криптосистема Эль-Гамаля с открытым ключом
			<span class="break-all">({{ p }}, {{ alpha || 'α' }}, {{ beta || 'β' }})</span>.
			Используется латинский алфавит с дополнительными символами «+», «*» и «!».
			<span
				v-if="text.trim()"
				class="block break-words"
			>а) Зашифровать {{ text.toUpperCase() }}, используя рандомизаторы {{ randomizers || 'r' }}.</span>
			<span
				v-if="cipher.trim()"
				class="block break-words"
			>б) Расшифровать {{ cipher.toUpperCase() }}.</span>
		</TaskStatement>

		<p
			v-if="key && !key.ok"
			class="error"
		>
			{{ key.error }}
		</p>
		<template v-if="key?.ok">
			<StepCard>
				<p class="tex-line">
					<TexMath :tex="`K=(${p},${key.alpha},${key.beta})`" />
					<TexMath :tex="`\\alpha=${key.alpha},\\quad\\beta=${key.beta},\\quad Z_{${p}}`" />
				</p>
				<p class="note">
					A = 0, B = 1, …, Z = 25, «+» = 26, «*» = 27, «!» = 28
				</p>
			</StepCard>

			<template v-if="encrypted">
				<p
					v-if="!encrypted.ok"
					class="error"
				>
					{{ encrypted.error }}
				</p>
				<StepCard
					v-else
					title="а) Зашифровать"
				>
					<div class="flex flex-wrap items-baseline gap-x-8 gap-y-2">
						<p class="seq">
							X = {{ encrypted.input }}
						</p>
						<div class="grid grid-flow-col grid-rows-2 gap-x-6 overflow-x-auto text-sm">
							<TexMath
								v-for="(step, i) in encrypted.steps"
								:key="i"
								:tex="`r_{${i + 1}}=${step.r}`"
							/>
						</div>
					</div>
					<p class="seq">
						X = ({{ encrypted.numbers.join(', ') }})
					</p>
					<ol class="space-y-3 text-sm">
						<li
							v-for="(step, i) in encrypted.steps"
							:key="i"
							class="min-w-0 border-t border-stone-200 pt-2 dark:border-stone-700"
						>
							<p class="tex-line">
								<TexMath :tex="`${i + 1})\\quad ${step.x}\\to (${step.b},${step.c})`" />
							</p>
							<p class="tex-line pl-5">
								<TexMath :tex="`r_{${i + 1}}=${step.r}`" />
							</p>
							<p class="tex-line pl-5">
								<TexMath :tex="`b_{${i + 1}}=${key.alpha}^{${step.r}}\\pmod{${p}}=${step.b}`" />
							</p>
							<p class="tex-line pl-5">
								<TexMath :tex="`c_{${i + 1}}=${step.x}\\cdot ${key.beta}^{${step.r}}\\pmod{${p}}`" />
								<TexMath :tex="`=${step.x}\\cdot ${step.betaPower}\\pmod{${p}}=${step.c}`" />
							</p>
						</li>
					</ol>
					<p class="answer">
						Y = ({{ encrypted.steps.flatMap((step) => [step.b, step.c]).join(', ') }}) = {{ encrypted.output }}
					</p>
				</StepCard>
			</template>

			<template v-if="decrypted">
				<p
					v-if="!decrypted.ok"
					class="error"
				>
					{{ decrypted.error }}
				</p>
				<StepCard
					v-else
					id="decrypt"
					title="б) Расшифровать"
				>
					<p class="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
						<strong>На контрольной распишите каждую пару полностью.</strong>
						За пропуск шагов могут снизить баллы.
					</p>
					<p class="seq">
						Y = {{ decrypted.input }} = ({{ decrypted.numbers.join(', ') }})
					</p>
					<p class="tex-line">
						<TexMath tex="\beta=\alpha^a\pmod{p},\qquad a=\,?" />
					</p>
					<div class="overflow-x-auto">
						<table class="text-center font-mono text-xs sm:text-sm">
							<tbody>
								<tr>
									<th class="pr-2 text-left">
										a
									</th>
									<td
										v-for="(_, a) in key.powers"
										:key="a"
										class="px-1 sm:px-2"
										:class="{ 'bg-amber-100 font-bold dark:bg-amber-900': a === key.a }"
									>
										{{ a }}
									</td>
								</tr>
								<tr>
									<th class="pr-2 text-left whitespace-nowrap">
										{{ key.alpha }}<sup>a</sup>
									</th>
									<td
										v-for="(power, a) in key.powers"
										:key="a"
										class="px-1 sm:px-2"
										:class="{ 'bg-amber-100 font-bold dark:bg-amber-900': a === key.a }"
									>
										{{ power }}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
					<p class="tex-line">
						<TexMath :tex="`\\Rightarrow a=${key.a}`" />
					</p>
					<ol class="space-y-3 text-sm">
						<li
							v-for="(step, i) in decrypted.steps"
							:key="i"
							class="min-w-0 border-t border-stone-200 pt-2 dark:border-stone-700"
						>
							<p class="tex-line">
								<TexMath :tex="`(${step.b},${step.c})\\to ${step.c}\\cdot(${step.b}^{${key.a}})^{-1}\\pmod{${p}}`" />
								<TexMath :tex="`=${step.c}\\cdot ${step.power}^{-1}\\pmod{${p}}`" />
								<TexMath :tex="`=${step.c}\\cdot ${step.inverse}\\pmod{${p}}`" />
								<TexMath :tex="`=${step.product}\\pmod{${p}}=${step.x}`" />
								<span class="font-mono font-semibold">→ {{ step.letter }}</span>
							</p>
							<p class="tex-line text-xs">
								<TexMath :tex="`${step.b}^{${key.a}}\\equiv ${step.power}\\pmod{${p}}`" />
								<TexMath :tex="`${step.power}^{-1}\\equiv ${step.inverse}\\pmod{${p}}`" />
								<TexMath :tex="`${step.power}\\cdot ${step.inverse}=${step.power * step.inverse}\\equiv 1\\pmod{${p}}`" />
							</p>
						</li>
					</ol>
					<p class="answer">
						X = ({{ decrypted.steps.map((step) => step.x).join(', ') }}) = {{ decrypted.output }}
					</p>
				</StepCard>
			</template>
		</template>
	</div>
</template>
