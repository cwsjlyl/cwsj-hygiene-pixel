// ============================================================================
// v9 RPG 128×128 Pixel Art Asset Pipeline
// Generates all native 128×128 RPG character sheets, portraits, creatures,
// world extras, minigame sprites, and street interactive tiles.
// Runs right after v8IpadCrispPipeline.mjs in `npm run assets`.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTERS, renderCharacterSheet, renderPortrait } from './rpg/characters.mjs';
import {
  renderMinigameSheet,
  renderNpcsPestsSheet,
  renderStreetTileset,
  renderWorldExtrasSheet
} from './rpg/creaturesAndItems.mjs';

const SPRITES_OUT = path.resolve('public/assets/sprites');
const TILES_OUT = path.resolve('public/assets/tilesets');
const UI_OUT = path.resolve('public/assets/ui');
const RUNTIME_CFG_PATH = path.resolve('src/gfx/v5RuntimeConfig.ts');

const t0 = Date.now();

// 1. Render all 9 RPG characters at native 128×128 per frame (512×640, 4×5 grid)
const charKeys = Object.keys(CHARACTERS);
for (const key of charKeys) {
  const sheet = renderCharacterSheet(key);
  const outPath = path.join(SPRITES_OUT, `char-rpg-${key}.png`);
  sheet.save(outPath);

  const portrait = renderPortrait(key);
  portrait.save(path.join(UI_OUT, `portrait-rpg-${key}.png`));
}
// Keep portrait-student-boy.png synced with the hero RPG portrait
fs.copyFileSync(
  path.join(UI_OUT, 'portrait-rpg-hero.png'),
  path.join(UI_OUT, 'portrait-student-boy.png')
);

// Remove obsolete v5 character webps/pngs superseded by v9 RPG 128×128 sheets
for (const stale of ['char-v5-hero.webp', 'char-v5-sister.webp', 'char-v5-mom.png', 'char-v5-passerby.png']) {
  const p = path.join(SPRITES_OUT, stale);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

// 2. Render 128×128 NPCs, Companion, Pests & Emotes (512×1024)
renderNpcsPestsSheet().save(path.join(SPRITES_OUT, 'sprites-npcs-pests.png'));

// 3. Render 128×128 RPG World Extras (cat, pigeon, collectibles, props: 512×512)
renderWorldExtrasSheet().save(path.join(SPRITES_OUT, 'rpg-world-extras.png'));

// 4. Render 128×128 Minigame Spritesheet (1024×512, 32 icons)
renderMinigameSheet().save(path.join(SPRITES_OUT, 'minigame-sprites.png'));

// 5. Render 128×128 Street Interactive Tileset (1024×1024, 8×8)
renderStreetTileset().save(path.join(TILES_OUT, 'tileset-hk-street.png'));

// 6. Append v9 RPG 128×128 flags to src/gfx/v5RuntimeConfig.ts
const existingCfg = fs.readFileSync(RUNTIME_CFG_PATH, 'utf8');
const v9Block =
  `\n// Appended by scripts/v9Rpg128Pipeline.mjs\n` +
  `export const V9_RPG_128_ENABLED: boolean = true;\n` +
  `export const V9_SPRITE_CELL: number = 128;\n` +
  `export const V9_CHARACTER_KEYS: readonly string[] = ${JSON.stringify(charKeys)};\n`;

if (!existingCfg.includes('V9_RPG_128_ENABLED')) {
  fs.writeFileSync(RUNTIME_CFG_PATH, existingCfg + v9Block);
}

const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
console.log(
  `[v9-rpg-128] Built ${charKeys.length} RPG 128x128 character sheets + portraits, ` +
  `sprites-npcs-pests (512x1024), rpg-world-extras (512x512), minigame-sprites (1024x512), ` +
  `tileset-hk-street (1024x1024) in ${elapsed}s`
);
