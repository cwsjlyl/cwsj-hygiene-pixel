import Phaser from 'phaser';
import { sanitizeSpriteTextureAlpha, syncHeroPortraitToDom } from '../gfx/CrispVisuals';
import { STREET_STANDALONE_PROP_SPECS } from '../gfx/v4StandaloneAssetKeys';
import {
  V5_HOME_MAP_EXT,
  V5_STREET_MAP_EXT,
  V5_VALID_STREET_PROPS,
  V6_HOME_PROPS_EXT,
  V6_STREET_PROPS_ATLAS,
  V6_STREET_PROPS_EXT,
  V9_CHARACTER_KEYS,
  V9_SPRITE_CELL
} from '../gfx/v5RuntimeConfig';

const ASSET_VER = '?v=15';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload(): void {
    const { width, height } = this.scale;
    const bg = this.add.rectangle(width / 2, height / 2, 520, 32, 0x1e293b).setStrokeStyle(3, 0x60a5fa);
    const fill = this.add.rectangle(width / 2 - 254, height / 2, 4, 22, 0x10b981).setOrigin(0, 0.5);
    const label = this.add.text(width / 2, height / 2 - 44, '載入 128×128 RPG 像素場景與角色...', {
      fontSize: '22px', color: '#fde047', fontStyle: 'bold', stroke: '#090d16', strokeThickness: 4
    }).setOrigin(0.5);

    this.load.on('progress', (val: number) => { fill.width = Math.max(4, 508 * val); });
    this.load.on('loaderror', (file: { key?: string; url?: string }) => {
      console.warn('[PreloadScene] Asset load warning:', file?.key, file?.url);
    });

    // Maps & Furniture Atlases
    this.load.image('map-home', `./assets/maps/map-home.${V5_HOME_MAP_EXT}${ASSET_VER}`);
    this.load.image('map-street', `./assets/maps/map-street.${V5_STREET_MAP_EXT}${ASSET_VER}`);
    this.load.atlas(
      'home-props',
      `./assets/sprites/home-props-atlas.${V6_HOME_PROPS_EXT}${ASSET_VER}`,
      `./assets/sprites/home-props-atlas.json${ASSET_VER}`
    );

    if (V6_STREET_PROPS_ATLAS) {
      this.load.atlas(
        'street-props',
        `./assets/sprites/street-props-atlas.${V6_STREET_PROPS_EXT}${ASSET_VER}`,
        `./assets/sprites/street-props-atlas.json${ASSET_VER}`
      );
    } else {
      STREET_STANDALONE_PROP_SPECS.forEach((spec) => {
        if (V5_VALID_STREET_PROPS.includes(spec.key)) {
          this.load.image(`prop-street-${spec.key}`, `./assets/sprites/props-street/${spec.key}.png${ASSET_VER}`);
        }
      });
    }

    // v9 Native 128x128 RPG Character Sheets (512x640, 4 dirs x 4 walk + 4 extras)
    const cell = V9_SPRITE_CELL;
    this.load.spritesheet('hero', `./assets/sprites/char-rpg-hero.png${ASSET_VER}`, {
      frameWidth: cell,
      frameHeight: cell
    });
    for (const key of V9_CHARACTER_KEYS) {
      if (key === 'hero') continue;
      this.load.spritesheet(`char-${key}`, `./assets/sprites/char-rpg-${key}.png${ASSET_VER}`, {
        frameWidth: cell,
        frameHeight: cell
      });
    }

    // v9 Native 128x128 Creatures, World Extras, Minigame Items & Street Tiles
    this.load.spritesheet('npcs', `./assets/sprites/sprites-npcs-pests.png${ASSET_VER}`, {
      frameWidth: cell,
      frameHeight: cell
    });
    this.load.spritesheet('world-extras', `./assets/sprites/rpg-world-extras.png${ASSET_VER}`, {
      frameWidth: cell,
      frameHeight: cell
    });
    this.load.spritesheet('mg', `./assets/sprites/minigame-sprites.png${ASSET_VER}`, {
      frameWidth: cell,
      frameHeight: cell
    });
    this.load.spritesheet('tiles-street', `./assets/tilesets/tileset-hk-street.png${ASSET_VER}`, {
      frameWidth: cell,
      frameHeight: cell
    });

    this.load.on('complete', () => {
      bg.destroy();
      fill.destroy();
      label.destroy();
    });
  }

  create(): void {
    try {
      if (this.textures.exists('map-home')) {
        this.textures.get('map-home').setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
      if (this.textures.exists('map-street')) {
        this.textures.get('map-street').setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      if (this.textures.exists('home-props')) {
        this.textures.get('home-props').setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      if (this.textures.exists('street-props')) {
        this.textures.get('street-props').setFilter(Phaser.Textures.FilterMode.NEAREST);
      }

      // Crisp NEAREST pixel art filtering for all 128x128 RPG spritesheets
      const pixelKeys = [
        'hero',
        'npcs',
        'world-extras',
        'mg',
        'tiles-street',
        ...V9_CHARACTER_KEYS.filter((k) => k !== 'hero').map((k) => `char-${k}`)
      ];
      for (const tk of pixelKeys) {
        sanitizeSpriteTextureAlpha(this, tk, Phaser.Textures.FilterMode.NEAREST, false);
      }

      syncHeroPortraitToDom(this);

      // Register 4-direction idle/walk + extra animations for Hero & all 8 RPG NPCs
      const dirs = ['down', 'left', 'right', 'up'] as const;
      const registerRpgCharAnims = (texKey: string, prefix: string, walkFps: number) => {
        if (!this.textures.exists(texKey)) return;
        dirs.forEach((dir, row) => {
          const b = row * 4;
          const idleKey = `${prefix}-idle-${dir}`;
          const walkKey = `${prefix}-walk-${dir}`;
          if (!this.anims.exists(idleKey)) {
            const idleFrames = dir === 'down'
              ? [{ key: texKey, frame: b }, { key: texKey, frame: 16 }]
              : [{ key: texKey, frame: b }];
            this.anims.create({
              key: idleKey,
              frames: idleFrames,
              frameRate: 2.2,
              repeat: -1
            });
          }
          if (!this.anims.exists(walkKey)) {
            this.anims.create({
              key: walkKey,
              frames: [
                { key: texKey, frame: b + 1 },
                { key: texKey, frame: b + 2 },
                { key: texKey, frame: b + 3 },
                { key: texKey, frame: b }
              ],
              frameRate: walkFps,
              repeat: -1
            });
          }
        });

        const cheerKey = `${prefix}-cheer`;
        if (!this.anims.exists(cheerKey)) {
          this.anims.create({
            key: cheerKey,
            frames: [
              { key: texKey, frame: 17 },
              { key: texKey, frame: 18 },
              { key: texKey, frame: 17 },
              { key: texKey, frame: 18 }
            ],
            frameRate: 7,
            repeat: 1
          });
        }

        const waveKey = `${prefix}-wave`;
        if (!this.anims.exists(waveKey)) {
          this.anims.create({
            key: waveKey,
            frames: [
              { key: texKey, frame: 0 },
              { key: texKey, frame: 19 }
            ],
            frameRate: 3,
            repeat: -1
          });
        }
      };

      registerRpgCharAnims('hero', 'hero', 8.5);
      for (const key of V9_CHARACTER_KEYS) {
        if (key === 'hero') continue;
        registerRpgCharAnims(`char-${key}`, `rpg-${key}`, 6);
      }

      // Legacy NPC fallback animations & Creature animations (128x128)
      ['fehd', 'mom', 'man', 'girl'].forEach((role, ri) => {
        const k = `npc-${role}-walk`;
        if (!this.anims.exists(k)) {
          this.anims.create({
            key: k,
            frames: [{ key: 'npcs', frame: ri * 4 }, { key: 'npcs', frame: ri * 4 + 1 }],
            frameRate: 4,
            repeat: -1
          });
        }
      });

      if (!this.anims.exists('companion-float')) {
        this.anims.create({
          key: 'companion-float',
          frames: this.anims.generateFrameNumbers('npcs', { start: 16, end: 19 }),
          frameRate: 5.5,
          repeat: -1
        });
      }
      if (!this.anims.exists('mosquito-fly')) {
        this.anims.create({
          key: 'mosquito-fly',
          frames: this.anims.generateFrameNumbers('npcs', { start: 20, end: 23 }),
          frameRate: 12,
          repeat: -1
        });
      }
      if (!this.anims.exists('rat-scurry')) {
        this.anims.create({
          key: 'rat-scurry',
          frames: this.anims.generateFrameNumbers('npcs', { start: 24, end: 25 }),
          frameRate: 8,
          repeat: -1
        });
      }
      if (!this.anims.exists('cat-idle')) {
        this.anims.create({
          key: 'cat-idle',
          frames: this.anims.generateFrameNumbers('world-extras', { start: 0, end: 3 }),
          frameRate: 2.4,
          repeat: -1
        });
      }
      if (!this.anims.exists('pigeon-peck')) {
        this.anims.create({
          key: 'pigeon-peck',
          frames: this.anims.generateFrameNumbers('world-extras', { start: 4, end: 7 }),
          frameRate: 3.2,
          repeat: -1
        });
      }
    } catch (err) {
      console.error('[PreloadScene] Non-fatal init error:', err);
    }

    this.scene.start('ExploreScene');
  }
}
