import type { BiomeId } from "./arcade";

export type SpriteBank = {
  ship: HTMLCanvasElement[];
  rocks: HTMLCanvasElement[];
  boom: HTMLCanvasElement[];
  bolt: HTMLCanvasElement[];
  cadet: HTMLCanvasElement[];
  nebula: HTMLImageElement | null;
  biomes: Partial<Record<BiomeId, HTMLImageElement>>;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function sliceSheet(img: HTMLImageElement, cols: number, rows: number): HTMLCanvasElement[] {
  const cw = Math.floor(img.width / cols);
  const ch = Math.floor(img.height / rows);
  const frames: HTMLCanvasElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cv = document.createElement("canvas");
      cv.width = cw;
      cv.height = ch;
      const ctx = cv.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
      frames.push(cv);
    }
  }
  return frames;
}

export async function loadSprites(): Promise<SpriteBank> {
  const [ship, rocks, boom, bolt, cadet, nebula, ice, solar, voidStorm] = await Promise.all([
    loadImage("/sprites/ship.png"),
    loadImage("/sprites/rocks.png"),
    loadImage("/sprites/boom.png"),
    loadImage("/sprites/bolt.png"),
    loadImage("/sprites/cadet.png"),
    loadImage("/art/nebula.jpg").catch(() => null),
    loadImage("/art/ice.jpg").catch(() => null),
    loadImage("/art/solar.jpg").catch(() => null),
    loadImage("/art/void.jpg").catch(() => null),
  ]);
  const biomes: SpriteBank["biomes"] = {};
  if (nebula) biomes.nebula = nebula;
  if (ice) biomes.ice = ice;
  if (solar) biomes.solar = solar;
  if (nebula) biomes.debris = nebula;
  if (voidStorm) biomes.void = voidStorm;
  return {
    ship: sliceSheet(ship, 2, 2),
    rocks: sliceSheet(rocks, 2, 2),
    boom: sliceSheet(boom, 2, 2),
    bolt: sliceSheet(bolt, 2, 2),
    cadet: sliceSheet(cadet, 4, 4),
    nebula,
    biomes,
  };
}
