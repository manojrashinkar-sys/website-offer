/* Types for the parts of card.js this site uses. */
export interface Crop { zoom: number; x: number; y: number }
export const STORY: { w: number; h: number };
export const DESIGNS: { id: string; label: string; light?: boolean }[];
export function decodeImageFile(file: File): Promise<ImageBitmap | HTMLImageElement>;
export function renderCard(options: {
  photo: CanvasImageSource;
  canvas: HTMLCanvasElement;
  brand: object;
  occasion?: string;
  lang?: string;
  name?: string;
  from?: string;
  design?: string;
  showQr?: boolean;
  transform?: Crop | null;
  size?: { w: number; h: number };
}): Promise<HTMLCanvasElement>;
export function cardFileName(brandId: string, name: string): string;
export function downloadCard(canvas: HTMLCanvasElement, filename: string): Promise<boolean>;
export function canShareFiles(): boolean;
export function shareCard(canvas: HTMLCanvasElement, filename: string, text?: string): Promise<boolean>;
