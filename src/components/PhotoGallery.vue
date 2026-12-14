<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useRouter } from 'vue-router';
import PhotoSwipeLightbox from 'photoswipe/lightbox';
import 'photoswipe/style.css';
import type { Photo } from '@/data/photos';

const props = defineProps<{ photos: Photo[]; galleryId: string; wide?: boolean }>();
const router = useRouter();

const root = useTemplateRef<HTMLElement>('root');
let lightbox: PhotoSwipeLightbox | null = null;

onMounted(() =>
{
	if (!root.value) return;

	lightbox = new PhotoSwipeLightbox({
		gallery: root.value,
		children: 'a',
		pswpModule: () => import('photoswipe'),
		closeTitle: 'Закрыть',
		zoomTitle: 'Масштаб',
		arrowPrevTitle: 'Назад',
		arrowNextTitle: 'Вперёд',
		errorMsg: 'Фото не загрузилось',
		bgOpacity: 0.95,
		padding: {
			top: 24,
			bottom: props.photos.some((p) => p.original)
				? 90
				: 48,
			left: 8,
			right: 8,
		},
	});

	lightbox.on('uiRegister', () =>
	{
		lightbox?.pswp?.ui?.registerElement({
			name: 'caption',
			order: 9,
			isButton: false,
			appendTo: 'root',
			onInit: (el, pswp) =>
			{
				el.className = 'pswp-caption';

				const caption = document.createElement('span');
				const toggle = document.createElement('button');
				let originalIndex = -1;

				caption.setAttribute('aria-live', 'polite');
				toggle.type = 'button';
				toggle.hidden = true;
				el.append(caption, toggle);

				// Подмена только текущего слайда. При следующем открытии снова показываем свой вариант.
				pswp.addFilter('itemData', (data, index) =>
				{
					const original = props.photos[index]?.original;

					if (index === originalIndex && original) return { ...data, src: original.src, msrc: undefined };

					return data;
				});
				toggle.addEventListener('click', () =>
				{
					originalIndex = originalIndex === pswp.currIndex
						? -1
						: pswp.currIndex;
					pswp.refreshSlideContent(pswp.currIndex);
				});
				pswp.on('change', () =>
				{
					const photo = props.photos[pswp.currIndex];
					const original = originalIndex === pswp.currIndex && photo?.original;

					caption.textContent = original
						? original.caption
						: photo?.caption ?? '';
					toggle.hidden = !photo?.original;
					toggle.textContent = original
						? 'Вернуться к исправленному фото'
						: 'Показать оригинал';
				});
			},
		});

		/* Цвет и ссылка различают ошибку вычисления и пропущенные шаги. */
		lightbox?.pswp?.ui?.registerElement({
			name: 'note',
			order: 8,
			isButton: false,
			appendTo: 'root',
			onInit: (el, pswp) =>
			{
				el.className = 'pswp-note';
				el.setAttribute('role', 'alert');
				pswp.on('change', () =>
				{
					const note = props.photos[pswp.currIndex]?.note;

					el.hidden = !note;
					el.replaceChildren();
					if (!note) return;

					const incomplete = note.kind === 'incomplete';
					const link = document.createElement('a');

					el.classList.toggle('pswp-note-incomplete', incomplete);
					link.href = router.resolve(note.to).href;
					link.textContent = incomplete
						? 'Подробное решение →'
						: 'Правильное решение →';
					link.addEventListener('click', (event) =>
					{
						event.preventDefault();
						void router.push(note.to);
					});
					el.append(`⚠ ${note.text} `, link);
				});
			},
		});
	});

	lightbox.init();
});

onBeforeUnmount(() =>
{
	const gallery = lightbox;

	lightbox = null;
	if (!gallery) return;

	// PhotoSwipe игнорирует закрытие во время анимации открытия.
	if (gallery.pswp?.opener.isOpening)
	{
		gallery.pswp.on('openingAnimationEnd', () => queueMicrotask(() => gallery.destroy()));
		return;
	}

	gallery.destroy();
});
</script>

<template>
	<div
		:id="galleryId"
		ref="root"
		class="grid gap-2"
		:class="wide ? 'max-w-sm grid-cols-1' : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'"
	>
		<a
			v-for="photo in photos"
			:key="photo.src"
			:href="photo.src"
			:data-pswp-width="photo.width"
			:data-pswp-height="photo.height"
			target="_blank"
			rel="noreferrer"
			class="group relative overflow-hidden rounded-lg border border-stone-200 bg-stone-100 dark:border-stone-800 dark:bg-stone-900"
		>
			<img
				:src="photo.thumb"
				:alt="photo.caption"
				loading="lazy"
				class="w-full transition group-hover:scale-[1.03]"
				:class="wide ? 'aspect-3/2 object-contain' : 'aspect-3/4 object-cover'"
			>
			<span
				v-if="photo.note"
				class="absolute inset-x-1 top-1 mx-auto w-fit rounded px-1.5 py-0.5 text-center text-[11px] font-semibold shadow"
				:class="photo.note.kind === 'incomplete' ? 'bg-orange-200 text-orange-950' : 'bg-red-600 text-white'"
			>{{ photo.note.kind === 'incomplete' ? '⚠ Неполное решение' : '⚠ Ошибка' }}</span>
			<span
				v-if="photo.original"
				class="absolute inset-x-1 top-1 mx-auto w-fit rounded bg-sky-100 px-1.5 py-0.5 text-center text-[11px] font-semibold text-sky-950 shadow"
			>Есть оригинал</span>
			<span class="block px-1.5 py-1 text-xs text-stone-600 dark:text-stone-300">{{ photo.caption }}</span>
		</a>
	</div>
</template>

<style>
.pswp-caption {
	position: absolute;
	inset: auto 0 0 0;
	padding: 10px 12px;
	text-align: center;
	font-size: 14px;
	color: #fff;
	background: linear-gradient(transparent, rgb(0 0 0 / 0.6));
	pointer-events: none;
}

.pswp-caption button {
	display: block;
	margin: 5px auto 0;
	padding: 6px 14px;
	border-radius: 8px;
	background: #fff;
	color: #0c4a6e;
	font-weight: 600;
	pointer-events: auto;
	cursor: pointer;
}

.pswp-caption button[hidden] {
	display: none;
}

.pswp-note {
	position: absolute;
	inset: auto 12px 48px 12px;
	max-width: 640px;
	margin: 0 auto;
	padding: 10px 14px;
	border-radius: 10px;
	font-size: 14px;
	line-height: 1.4;
	color: #fff;
	background: rgb(185 28 28 / 0.92);
	box-shadow: 0 4px 16px rgb(0 0 0 / 0.4);
}

.pswp-note a {
	font-weight: 600;
	white-space: nowrap;
	text-decoration: underline;
	color: inherit;
}

.pswp-note-incomplete {
	background: #ffedd5;
	color: #7c2d12;
}
</style>
