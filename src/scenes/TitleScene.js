import Phaser from 'phaser';
import { TEXTURE_KEYS } from '../assets/assetManifest.js';
import {
  GAME_DIMENSIONS,
  LEVEL_DEFINITIONS,
  SCENE_KEYS
} from '../config/constants.js';
import { PALETTE_HEX, PALETTE_NUM } from '../config/palette.js';
import { progressionState } from '../game/state/ProgressionState.js';
import { soundManager } from '../utils/SoundManager.js';

const MENU_COLORS = Object.freeze({
  ELEPHANT_GREY: 0x2a2d34,
  ELEPHANT_DARK: 0x1e2026,
  ELEPHANT_PANEL: 0x323640,
  ELEPHANT_HOVER: 0x3d424e,
  COPPER: 0xc88042,
  COPPER_LIGHT: 0xe39d5c,
  COPPER_DARK: 0x8a5224,
  COPPER_HEX: '#C88042',
  COPPER_LIGHT_HEX: '#E39D5C',
  IVORY_HEX: '#F2EDE4',
  MUTED_SILVER_HEX: '#B5BAC4'
});

/**
 * TitleScene presents the SOUNDBOARD-FRET RHEOSTAT main menu with a dark
 * elephant-grey workshop atmosphere, copper-trimmed mechanical UI, animated
 * background gears/coils, and functional sub-screens.
 */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.TITLE);
    this.selectedLevelId = 1;
    this.activeModal = null;
    this.isTransitioning = false;
    this.gears = [];
    this.dustMotes = [];
  }

  create() {
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;
    this.selectedLevelId = 1;
    this.activeModal = null;
    this.isTransitioning = false;
    this.gears = [];
    this.dustMotes = [];

    this.drawWorkshopBackdrop(WIDTH, HEIGHT);
    this.createMechanicalDecorations(WIDTH, HEIGHT);
    this.createTitleHeader(WIDTH);
    this.createMainMenuButtons(WIDTH, HEIGHT);
    this.createFooterHints(WIDTH, HEIGHT);
    this.registerKeyboardShortcuts();
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const gear of this.gears) {
      gear.sprite.rotation += gear.speed * dt;
    }
    for (const mote of this.dustMotes) {
      mote.circle.y -= mote.speedY * dt;
      mote.circle.x += Math.sin(_time * 0.001 + mote.phase) * 6 * dt;
      if (mote.circle.y < -10) {
        mote.circle.y = GAME_DIMENSIONS.HEIGHT + 10;
        mote.circle.x = Phaser.Math.Between(40, GAME_DIMENSIONS.WIDTH - 40);
      }
    }
  }

  drawWorkshopBackdrop(width, height) {
    // Dark elephant-grey base
    this.add.rectangle(width / 2, height / 2, width, height, MENU_COLORS.ELEPHANT_GREY);

    // Subtle radial workshop vignette
    const vignette = this.add.graphics();
    vignette.fillStyle(MENU_COLORS.ELEPHANT_DARK, 0.55);
    vignette.fillRect(0, 0, width, 90);
    vignette.fillRect(0, height - 90, width, 90);
    vignette.fillRect(0, 0, 110, height);
    vignette.fillRect(width - 110, 0, 110, height);

    // Subtle workbench blueprint grid
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x3b404c, 0.35);
    for (let x = 0; x <= width; x += 40) {
      grid.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 40) {
      grid.lineBetween(0, y, width, y);
    }

    // Copper outer frame with corner rivets
    const frame = this.add.graphics();
    frame.lineStyle(4, MENU_COLORS.COPPER, 0.9);
    frame.strokeRect(18, 18, width - 36, height - 36);
    frame.lineStyle(1.5, MENU_COLORS.COPPER_LIGHT, 0.45);
    frame.strokeRect(26, 26, width - 52, height - 52);

    const rivetPositions = [
      [34, 34],
      [width - 34, 34],
      [34, height - 34],
      [width - 34, height - 34]
    ];
    for (const [rx, ry] of rivetPositions) {
      frame.fillStyle(MENU_COLORS.COPPER_LIGHT, 1);
      frame.fillCircle(rx, ry, 5);
      frame.lineStyle(1.5, MENU_COLORS.COPPER_DARK, 1);
      frame.strokeCircle(rx, ry, 5);
    }
  }

  createMechanicalDecorations(width, height) {
    // Rotating copper & steel gears in the background corners
    this.gears.push(
      { sprite: this.createGearGraphic(130, 145, 76, 12, MENU_COLORS.COPPER_DARK, 0.38), speed: 0.22 },
      { sprite: this.createGearGraphic(225, 225, 46, 9, MENU_COLORS.COPPER, 0.32), speed: -0.36 },
      { sprite: this.createGearGraphic(width - 140, height - 150, 88, 14, MENU_COLORS.COPPER_DARK, 0.36), speed: -0.18 },
      { sprite: this.createGearGraphic(width - 245, height - 230, 50, 10, MENU_COLORS.COPPER, 0.3), speed: 0.32 }
    );

    // Floating workshop soundboard & rheostat coil silhouettes
    const soundboardImg = this.add
      .image(200, 490, TEXTURE_KEYS.SOUNDBOARD_BODY)
      .setScale(0.75)
      .setAngle(-8)
      .setAlpha(0.28);

    const coilImg = this.add
      .image(width - 200, 210, TEXTURE_KEYS.RHEOSTAT_COIL)
      .setScale(1.0)
      .setAlpha(0.32);

    this.tweens.add({
      targets: soundboardImg,
      y: 478,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.tweens.add({
      targets: coilImg,
      y: 222,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Subtle warm workshop dust motes
    for (let i = 0; i < 18; i += 1) {
      const circle = this.add.circle(
        Phaser.Math.Between(40, width - 40),
        Phaser.Math.Between(40, height - 40),
        Phaser.Math.FloatBetween(1.2, 2.6),
        MENU_COLORS.COPPER_LIGHT,
        Phaser.Math.FloatBetween(0.12, 0.32)
      );
      this.dustMotes.push({
        circle,
        speedY: Phaser.Math.FloatBetween(10, 22),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
      });
    }
  }

  createGearGraphic(x, y, radius, teeth, color, alpha) {
    const g = this.add.graphics({ x, y });
    g.setAlpha(alpha);
    g.fillStyle(color, 1);
    g.lineStyle(2, MENU_COLORS.COPPER_LIGHT, 0.6);

    const outerR = radius;
    const innerR = radius * 0.78;
    const holeR = radius * 0.32;
    const step = (Math.PI * 2) / (teeth * 2);

    g.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = i * step;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) {
        g.moveTo(px, py);
      } else {
        g.lineTo(px, py);
      }
    }
    g.closePath();
    g.fillPath();
    g.strokePath();

    g.fillStyle(MENU_COLORS.ELEPHANT_GREY, 1);
    g.fillCircle(0, 0, holeR);
    g.strokeCircle(0, 0, holeR);

    return g;
  }

  createTitleHeader(width) {
    this.add
      .text(width / 2, 76, 'ACOUSTIC ENGINEERING WORKSHOP // G1605', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: MENU_COLORS.COPPER_LIGHT_HEX,
        letterSpacing: 3
      })
      .setOrigin(0.5);

    const titleText = this.add
      .text(width / 2, 128, 'SOUNDBOARD-FRET RHEOSTAT', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '50px',
        fontStyle: 'bold',
        color: MENU_COLORS.IVORY_HEX,
        stroke: '#16181D',
        strokeThickness: 6
      })
      .setOrigin(0.5);

    // Copper underline bar
    const bar = this.add.graphics();
    bar.lineStyle(2.5, MENU_COLORS.COPPER, 0.95);
    bar.lineBetween(width / 2 - 280, 166, width / 2 + 280, 166);
    bar.fillStyle(MENU_COLORS.COPPER_LIGHT, 1);
    bar.fillCircle(width / 2, 166, 4);

    this.add
      .text(
        width / 2,
        190,
        'Precision Fret Calibration  •  Copper Coil Resistance  •  Workshop Control',
        {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: '16px',
          color: MENU_COLORS.MUTED_SILVER_HEX
        }
      )
      .setOrigin(0.5);

    // Subtle breathing glow on title
    this.tweens.add({
      targets: titleText,
      alpha: 0.92,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  createMainMenuButtons(width, _height) {
    const startY = 258;
    const spacing = 62;
    const buttonWidth = 360;
    const buttonHeight = 48;

    const menuItems = [
      {
        label: 'PLAY GAME',
        accent: true,
        onClick: () => this.startLevel(1)
      },
      {
        label: 'LEVEL SELECTION',
        accent: false,
        onClick: () => this.openLevelSelectionModal()
      },
      {
        label: 'HOW TO PLAY',
        accent: false,
        onClick: () => this.openHowToPlayModal()
      },
      {
        label: 'SETTINGS',
        accent: false,
        onClick: () => this.openSettingsModal()
      },
      {
        label: 'CREDITS',
        accent: false,
        onClick: () => this.openCreditsModal()
      },
      {
        label: 'EXIT / RETURN',
        accent: false,
        onClick: () => this.openExitModal()
      }
    ];

    menuItems.forEach((item, index) => {
      this.createCopperButton(
        width / 2,
        startY + index * spacing,
        buttonWidth,
        buttonHeight,
        item.label,
        item.onClick,
        item.accent
      );
    });
  }

  createCopperButton(x, y, width, height, label, onClick, isPrimary = false) {
    const container = this.add.container(x, y);

    const baseFill = isPrimary ? MENU_COLORS.COPPER_DARK : MENU_COLORS.ELEPHANT_PANEL;
    const hoverFill = isPrimary ? MENU_COLORS.COPPER : MENU_COLORS.ELEPHANT_HOVER;
    const borderColor = isPrimary ? MENU_COLORS.COPPER_LIGHT : MENU_COLORS.COPPER;

    const bg = this.add
      .rectangle(0, 0, width, height, baseFill, 0.96)
      .setStrokeStyle(2.5, borderColor, 1);

    const innerTrim = this.add
      .rectangle(0, 0, width - 8, height - 8)
      .setStrokeStyle(1, MENU_COLORS.COPPER_LIGHT, 0.25);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: MENU_COLORS.IVORY_HEX,
        letterSpacing: 2
      })
      .setOrigin(0.5);

    container.add([bg, innerTrim, text]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => {
      if (this.activeModal) return;
      soundManager.playTick?.(520);
      bg.setFillStyle(hoverFill, 1);
      bg.setStrokeStyle(2.5, MENU_COLORS.COPPER_LIGHT, 1);
      this.tweens.add({
        targets: container,
        scaleX: 1.03,
        scaleY: 1.03,
        duration: 110,
        ease: 'Quad.easeOut'
      });
    });

    container.on('pointerout', () => {
      bg.setFillStyle(baseFill, 0.96);
      bg.setStrokeStyle(2.5, borderColor, 1);
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 110,
        ease: 'Quad.easeOut'
      });
    });

    container.on('pointerdown', () => {
      if (this.activeModal) return;
      soundManager.unlock();
      soundManager.playCalibrationSuccess?.();
      this.tweens.add({
        targets: container,
        scaleX: 0.96,
        scaleY: 0.96,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          onClick();
        }
      });
    });

    return container;
  }

  createFooterHints(width, height) {
    this.add
      .text(
        width / 2,
        height - 42,
        'Click any workshop control above  •  [ENTER] Quick Play Level 1  •  [ESC] Close Panel',
        {
          fontFamily: 'Consolas, monospace',
          fontSize: '13px',
          color: MENU_COLORS.COPPER_LIGHT_HEX
        }
      )
      .setOrigin(0.5);
  }

  registerKeyboardShortcuts() {
    this.input.keyboard.addCapture(['ENTER', 'ESC']);
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.activeModal) {
        this.startLevel(1);
      }
    });
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.activeModal) {
        this.closeModal();
      }
    });
  }

  startLevel(levelId) {
    if (this.isTransitioning) return;
    if (!progressionState.isLevelUnlocked(levelId)) return;

    this.isTransitioning = true;
    soundManager.unlock();
    this.cameras.main.fadeOut(240, 20, 22, 28);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENE_KEYS.WORKSHOP, { levelId });
    });
  }

  closeModal() {
    if (this.activeModal) {
      this.activeModal.destroy();
      this.activeModal = null;
    }
  }

  createModalShell(title, panelWidth = 660, panelHeight = 440) {
    this.closeModal();
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;
    const modal = this.add.container(0, 0).setDepth(100);

    const backdrop = this.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x0f1116, 0.78)
      .setInteractive();

    const panel = this.add
      .rectangle(WIDTH / 2, HEIGHT / 2, panelWidth, panelHeight, MENU_COLORS.ELEPHANT_DARK, 0.98)
      .setStrokeStyle(3, MENU_COLORS.COPPER, 1);

    const titleText = this.add
      .text(WIDTH / 2, HEIGHT / 2 - panelHeight / 2 + 38, title, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: MENU_COLORS.COPPER_LIGHT_HEX
      })
      .setOrigin(0.5);

    const divider = this.add.graphics();
    divider.lineStyle(1.5, MENU_COLORS.COPPER, 0.65);
    divider.lineBetween(
      WIDTH / 2 - panelWidth / 2 + 36,
      HEIGHT / 2 - panelHeight / 2 + 68,
      WIDTH / 2 + panelWidth / 2 - 36,
      HEIGHT / 2 - panelHeight / 2 + 68
    );

    const closeBtn = this.createModalButton(
      WIDTH / 2,
      HEIGHT / 2 + panelHeight / 2 - 42,
      190,
      40,
      'RETURN TO MENU',
      () => this.closeModal()
    );

    modal.add([backdrop, panel, titleText, divider, closeBtn]);
    this.activeModal = modal;
    return modal;
  }

  createModalButton(x, y, width, height, label, onClick) {
    const btn = this.add.container(x, y);
    const bg = this.add
      .rectangle(0, 0, width, height, MENU_COLORS.ELEPHANT_PANEL, 1)
      .setStrokeStyle(2, MENU_COLORS.COPPER, 1);
    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: MENU_COLORS.IVORY_HEX
      })
      .setOrigin(0.5);

    btn.add([bg, text]);
    btn.setSize(width, height);
    btn.setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => {
      bg.setFillStyle(MENU_COLORS.COPPER_DARK, 1);
      bg.setStrokeStyle(2, MENU_COLORS.COPPER_LIGHT, 1);
    });
    btn.on('pointerout', () => {
      bg.setFillStyle(MENU_COLORS.ELEPHANT_PANEL, 1);
      bg.setStrokeStyle(2, MENU_COLORS.COPPER, 1);
    });
    btn.on('pointerdown', () => {
      soundManager.unlock();
      soundManager.playTick?.(440);
      onClick();
    });

    return btn;
  }

  openLevelSelectionModal() {
    const modal = this.createModalShell('LEVEL SELECTION', 720, 440);
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;

    LEVEL_DEFINITIONS.forEach((level, idx) => {
      const unlocked = progressionState.isLevelUnlocked(level.id);
      const cardX = WIDTH / 2 + (idx === 0 ? -165 : 165);
      const cardY = HEIGHT / 2 - 10;

      const card = this.add.container(cardX, cardY);
      const cardBg = this.add
        .rectangle(0, 0, 290, 210, MENU_COLORS.ELEPHANT_PANEL, 0.95)
        .setStrokeStyle(2.5, unlocked ? MENU_COLORS.COPPER : 0x555a66, 1);

      const codeText = this.add
        .text(0, -68, level.code, {
          fontFamily: 'Consolas, monospace',
          fontSize: '15px',
          color: unlocked ? MENU_COLORS.COPPER_LIGHT_HEX : '#7A808E'
        })
        .setOrigin(0.5);

      const nameText = this.add
        .text(0, -34, level.name, {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: unlocked ? MENU_COLORS.IVORY_HEX : '#7A808E',
          align: 'center',
          wordWrap: { width: 250 }
        })
        .setOrigin(0.5);

      const infoText = this.add
        .text(
          0,
          18,
          `Target: ${level.targetOhms} Ω\nDeliveries: ${level.targetDeliveries}`,
          {
            fontFamily: 'Consolas, monospace',
            fontSize: '14px',
            color: MENU_COLORS.MUTED_SILVER_HEX,
            align: 'center'
          }
        )
        .setOrigin(0.5);

      const statusText = this.add
        .text(0, 74, unlocked ? 'CLICK TO LAUNCH' : 'LOCKED (CLEAR LV-01)', {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: unlocked ? PALETTE_HEX.SAGE_SAFE : PALETTE_HEX.CORAL_ALERT
        })
        .setOrigin(0.5);

      card.add([cardBg, codeText, nameText, infoText, statusText]);
      if (unlocked) {
        card.setSize(290, 210);
        card.setInteractive({ useHandCursor: true });
        card.on('pointerover', () => {
          cardBg.setFillStyle(MENU_COLORS.ELEPHANT_HOVER, 1);
          cardBg.setStrokeStyle(2.5, MENU_COLORS.COPPER_LIGHT, 1);
        });
        card.on('pointerout', () => {
          cardBg.setFillStyle(MENU_COLORS.ELEPHANT_PANEL, 0.95);
          cardBg.setStrokeStyle(2.5, MENU_COLORS.COPPER, 1);
        });
        card.on('pointerdown', () => {
          this.closeModal();
          this.startLevel(level.id);
        });
      }

      modal.add(card);
    });
  }

  openHowToPlayModal() {
    const modal = this.createModalShell('HOW TO PLAY', 700, 440);
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;

    const instructions = [
      '1. Adjust the Copper Rheostat slider to match the target Resistance (Ω).',
      '2. Higher resistance slows the conveyor motor; lower resistance speeds it up.',
      '3. Keep soundboard carriages safely spaced to avoid workshop collisions.',
      '4. Watch for ZERO-FRICTION and HIGH-FRICTION room state shifts.',
      '5. Deliver the required number of calibrated soundboards before time runs out.'
    ].join('\n\n');

    const body = this.add
      .text(WIDTH / 2, HEIGHT / 2 - 12, instructions, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '16px',
        color: MENU_COLORS.IVORY_HEX,
        lineSpacing: 6,
        wordWrap: { width: 600 }
      })
      .setOrigin(0.5);

    modal.add(body);
  }

  openSettingsModal() {
    const modal = this.createModalShell('WORKSHOP SETTINGS', 640, 410);
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;

    const audioLabel = this.add
      .text(WIDTH / 2 - 130, HEIGHT / 2 - 55, 'Workshop Audio (SFX):', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        color: MENU_COLORS.IVORY_HEX
      })
      .setOrigin(0.5);

    const getMuteLabel = () => (soundManager.isMuted() ? 'MUTED' : 'ENABLED');

    const muteBtn = this.createModalButton(
      WIDTH / 2 + 120,
      HEIGHT / 2 - 55,
      160,
      42,
      getMuteLabel(),
      () => {
        soundManager.toggleMute();
        const labelObj = muteBtn.list[1];
        if (labelObj) {
          labelObj.setText(getMuteLabel());
        }
      }
    );

    const volLabel = this.add
      .text(WIDTH / 2 - 130, HEIGHT / 2 + 10, 'Master Volume:', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        color: MENU_COLORS.IVORY_HEX
      })
      .setOrigin(0.5);

    const getVolText = () => `${Math.round(soundManager.getVolume() * 100)}%`;
    const volValue = this.add
      .text(WIDTH / 2 + 120, HEIGHT / 2 + 10, getVolText(), {
        fontFamily: 'Consolas, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: MENU_COLORS.COPPER_LIGHT_HEX
      })
      .setOrigin(0.5);

    const volDownBtn = this.createModalButton(
      WIDTH / 2 + 35,
      HEIGHT / 2 + 10,
      46,
      36,
      '-',
      () => {
        soundManager.setVolume(soundManager.getVolume() - 0.1);
        volValue.setText(getVolText());
      }
    );

    const volUpBtn = this.createModalButton(
      WIDTH / 2 + 205,
      HEIGHT / 2 + 10,
      46,
      36,
      '+',
      () => {
        soundManager.setVolume(soundManager.getVolume() + 0.1);
        volValue.setText(getVolText());
      }
    );

    const resetBtn = this.createModalButton(
      WIDTH / 2,
      HEIGHT / 2 + 65,
      210,
      38,
      'RESET PROGRESS',
      () => {
        progressionState.resetProgress();
        const labelObj = resetBtn.list[1];
        if (labelObj) {
          labelObj.setText('PROGRESS RESET!');
        }
      }
    );

    const noteText = this.add
      .text(
        WIDTH / 2,
        HEIGHT / 2 + 112,
        'Audio & progression are saved automatically to localStorage.',
        {
          fontFamily: 'Consolas, monospace',
          fontSize: '12px',
          color: MENU_COLORS.MUTED_SILVER_HEX
        }
      )
      .setOrigin(0.5);

    modal.add([audioLabel, muteBtn, volLabel, volValue, volDownBtn, volUpBtn, resetBtn, noteText]);
  }

  openCreditsModal() {
    const modal = this.createModalShell('CREDITS', 620, 400);
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;

    const creditsText = [
      'SOUNDBOARD-FRET RHEOSTAT',
      'Project G1605: Luthier Rheostat',
      '',
      'Engine: Phaser 3 + Vite',
      'Audio: Procedural Web Audio Synthesizer',
      'Design: Dark Elephant-Grey & Copper Workshop UI'
    ].join('\n');

    const body = this.add
      .text(WIDTH / 2, HEIGHT / 2 - 10, creditsText, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '17px',
        color: MENU_COLORS.IVORY_HEX,
        align: 'center',
        lineSpacing: 8
      })
      .setOrigin(0.5);

    modal.add(body);
  }

  openExitModal() {
    const modal = this.createModalShell('EXIT / RETURN', 580, 320);
    const { WIDTH, HEIGHT } = GAME_DIMENSIONS;

    const msg = this.add
      .text(
        WIDTH / 2,
        HEIGHT / 2 - 20,
        'You are running in a browser viewport.\nClose this tab to exit, or return to the workshop menu.',
        {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: '16px',
          color: MENU_COLORS.IVORY_HEX,
          align: 'center',
          lineSpacing: 6
        }
      )
      .setOrigin(0.5);

    modal.add(msg);
  }
}
