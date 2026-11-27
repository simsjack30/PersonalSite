import projectColumns from './projects.json';

export interface Project {
	image: string;
	title: string;
	kind: string;
	description: string;
	url: string;
	source: string;
	technologies: string;
}

export const columns: Project[][] = projectColumns;
export const initialRows = [2, 2, 1, 0, 0];

export function imagePath(project: Project, width: 384 | 768, grayscale = false) {
	return `/projects/${project.image.replace(/\.png$/, '')}-${width}${grayscale ? '-gray' : ''}.webp`;
}
