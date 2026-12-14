export interface Photo
{
	src: string;
	thumb: string;
	width: number;
	height: number;
	caption: string;
	note?: PhotoNote;

	/** Снимок до переноса части решения. */
	original?: { src: string; caption: string };
}

export interface PhotoNote
{
	kind?: 'error' | 'incomplete';
	text: string;
	to: string;
}

export interface PartPhotos
{
	part: number;
	photos: Photo[];
}
