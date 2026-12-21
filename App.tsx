import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type GameStatus = 'title' | 'playing' | 'won' | 'lost';
type Direction = 'up' | 'down' | 'left' | 'right';

type GameState = {
  status: GameStatus;
  heroX: number;
  heroY: number;
  heroHealth: number;
  energy: number;
  spiritX: number;
  spiritY: number;
  spiritHealth: number;
  lastHitAt: number;
  lastPulseAt: number;
  pulseUntil: number;
};

const HERO_SIZE = 42;
const SPIRIT_SIZE = 42;
const HERO_SPEED = 190;
const SPIRIT_SPEED = 68;
const PULSE_RANGE = 118;
const PULSE_COST = 24;
const INITIAL_HEALTH = 5;
const INITIAL_SPIRIT_HEALTH = 4;

const initialGame: GameState = {
  status: 'title',
  heroX: 0,
  heroY: 0,
  heroHealth: INITIAL_HEALTH,
  energy: 100,
  spiritX: 0,
  spiritY: 0,
  spiritHealth: INITIAL_SPIRIT_HEALTH,
  lastHitAt: 0,
  lastPulseAt: 0,
  pulseUntil: 0,
};

export default function App() {
  const gameRef = useRef<GameState>({ ...initialGame });
  const heldRef = useRef<Record<Direction, boolean>>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const arenaRef = useRef({ width: 0, height: 0 });
  const [game, setGame] = useState<GameState>({ ...initialGame });
  const [arenaSize, setArenaSize] = useState({ width: 0, height: 0 });

  const startGame = () => {
    const { width, height } = arenaRef.current;
    heldRef.current = { up: false, down: false, left: false, right: false };
    gameRef.current = {
      ...initialGame,
      status: 'playing',
      heroX: width * 0.26,
      heroY: height * 0.72,
      spiritX: width * 0.73,
      spiritY: height * 0.3,
    };
    setGame({ ...gameRef.current });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const current = gameRef.current;
      if (current.status !== 'playing') return;

      const { width, height } = arenaRef.current;
      if (width <= 0 || height <= 0) return;

      const seconds = 0.05;
      let moveX = Number(heldRef.current.right) - Number(heldRef.current.left);
      let moveY = Number(heldRef.current.down) - Number(heldRef.current.up);
      const magnitude = Math.hypot(moveX, moveY);
      if (magnitude > 0) {
        moveX /= magnitude;
        moveY /= magnitude;
      }

      current.heroX = Math.max(
        HERO_SIZE / 2,
        Math.min(width - HERO_SIZE / 2, current.heroX + moveX * HERO_SPEED * seconds),
      );
      current.heroY = Math.max(
        HERO_SIZE / 2,
        Math.min(height - HERO_SIZE / 2, current.heroY + moveY * HERO_SPEED * seconds),
      );
      current.energy = Math.min(100, current.energy + seconds * 7);

      const dx = current.heroX - current.spiritX;
      const dy = current.heroY - current.spiritY;
      const distance = Math.hypot(dx, dy);
      if (distance > 0.01) {
        current.spiritX += (dx / distance) * SPIRIT_SPEED * seconds;
        current.spiritY += (dy / distance) * SPIRIT_SPEED * seconds;
      }

      const now = Date.now();
      if (distance < (HERO_SIZE + SPIRIT_SIZE) * 0.56 && now - current.lastHitAt > 1000) {
        current.heroHealth = Math.max(0, current.heroHealth - 1);
        current.lastHitAt = now;
        if (current.heroHealth === 0) current.status = 'lost';
      }

      setGame({ ...current });
    }, 50);

    return () => clearInterval(interval);
  }, []);

  const pulse = () => {
    const current = gameRef.current;
    const now = Date.now();
    if (
      current.status !== 'playing' ||
      current.energy < PULSE_COST ||
      now - current.lastPulseAt < 360
    ) {
      return;
    }

    current.energy -= PULSE_COST;
    current.lastPulseAt = now;
    current.pulseUntil = now + 280;
    if (Math.hypot(current.heroX - current.spiritX, current.heroY - current.spiritY) <= PULSE_RANGE) {
      current.spiritHealth = Math.max(0, current.spiritHealth - 1);
      if (current.spiritHealth === 0) current.status = 'won';
    }
    setGame({ ...current });
  };

  const onArenaLayout = (width: number, height: number) => {
    arenaRef.current = { width, height };
    setArenaSize({ width, height });
    if (gameRef.current.status === 'title') {
      gameRef.current.heroX = width * 0.26;
      gameRef.current.heroY = height * 0.72;
      gameRef.current.spiritX = width * 0.73;
      gameRef.current.spiritY = height * 0.3;
    }
  };

  const button = (
    label: string,
    onPress: () => void,
  ) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        pressed && styles.pressedButton,
      ]}
    >
      <Text style={styles.actionButtonText}>{label}</Text>
    </Pressable>
  );

  const renderDirection = (direction: Direction, label: string) => (
    <Pressable
      key={direction}
      accessibilityLabel={`Move ${direction}`}
      accessibilityRole="button"
      onPressIn={() => {
        heldRef.current[direction] = true;
      }}
      onPressOut={() => {
        heldRef.current[direction] = false;
      }}
      style={({ pressed }) => [styles.padButton, pressed && styles.padPressed]}
    >
      <Text style={styles.padText}>{label}</Text>
    </Pressable>
  );

  const pulseActive = Date.now() < game.pulseUntil;
  const spiritVisible = game.status !== 'title' && game.spiritHealth > 0;
  const arenaReady = arenaSize.width > 0 && arenaSize.height > 0;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>FIELD REPORT  /  001</Text>
          <Text style={styles.wordmark}>SPIRIT<Text style={styles.wordmarkAccent}>//</Text>WARD</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>OFFLINE</Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <View style={styles.statusCard}>
          <Text style={styles.statLabel}>WARDEN</Text>
          <View style={styles.healthRow}>
            {Array.from({ length: INITIAL_HEALTH }, (_, index) => (
              <View
                key={index}
                style={[styles.healthPip, index >= game.heroHealth && styles.emptyPip]}
              />
            ))}
          </View>
        </View>
        <View style={[styles.statusCard, styles.enemyCard]}>
          <Text style={styles.statLabel}>RIFT SHADE</Text>
          <View style={styles.healthRow}>
            {Array.from({ length: INITIAL_SPIRIT_HEALTH }, (_, index) => (
              <View
                key={index}
                style={[styles.enemyPip, index >= game.spiritHealth && styles.emptyPip]}
              />
            ))}
          </View>
        </View>
      </View>

      <View style={styles.energyRow}>
        <Text style={styles.energyLabel}>AURA</Text>
        <View style={styles.energyTrack}>
          <View style={[styles.energyFill, { width: `${game.energy}%` }]} />
        </View>
        <Text style={styles.energyValue}>{Math.floor(game.energy)}%</Text>
      </View>

      <View
        style={styles.arena}
        onLayout={(event) =>
          onArenaLayout(event.nativeEvent.layout.width, event.nativeEvent.layout.height)
        }
      >
        <View pointerEvents="none" style={styles.arenaGrid} />
        <View pointerEvents="none" style={[styles.orbit, styles.orbitOne]} />
        <View pointerEvents="none" style={[styles.orbit, styles.orbitTwo]} />
        <View pointerEvents="none" style={styles.riftMark}>
          <View style={styles.riftCore} />
        </View>
        <View pointerEvents="none" style={styles.arenaCaption}>
          <Text style={styles.arenaCaptionText}>SECTOR 07  /  VEIL DISTRICT</Text>
        </View>

        {arenaReady && (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.hero,
                {
                  left: game.heroX - HERO_SIZE / 2,
                  top: game.heroY - HERO_SIZE / 2,
                },
              ]}
            >
              <View style={styles.heroCore} />
              <View style={styles.heroMark} />
            </View>
            {spiritVisible && (
              <View
                pointerEvents="none"
                style={[
                  styles.spirit,
                  {
                    left: game.spiritX - SPIRIT_SIZE / 2,
                    top: game.spiritY - SPIRIT_SIZE / 2,
                  },
                ]}
              >
                <View style={styles.spiritEye} />
                <View style={styles.spiritMouth} />
              </View>
            )}
            {pulseActive && (
              <View
                pointerEvents="none"
                style={[
                  styles.pulseRing,
                  {
                    left: game.heroX - 60,
                    top: game.heroY - 60,
                  },
                ]}
              />
            )}
          </>
        )}

        {game.status === 'title' && (
          <View style={styles.overlay}>
            <Text style={styles.titleKicker}>THE VEIL IS THINNING</Text>
            <Text style={styles.title}>A quiet city.{'\n'}A restless dark.</Text>
            <Text style={styles.bodyText}>
              Guide a lantern warden through the rift. Keep your distance, build your aura, and send
              the shade back.
            </Text>
            {button('ENTER THE RIFT', startGame)}
            <Text style={styles.finePrint}>A SHORT, ORIGINAL SUPERNATURAL FIELD TEST</Text>
          </View>
        )}

        {(game.status === 'won' || game.status === 'lost') && (
          <View style={styles.overlay}>
            <Text style={styles.titleKicker}>
              {game.status === 'won' ? 'RIFT SEALED' : 'WARDEN DOWN'}
            </Text>
            <Text style={styles.title}>
              {game.status === 'won' ? 'The light holds.' : 'The veil remains.'}
            </Text>
            <Text style={styles.bodyText}>
              {game.status === 'won'
                ? 'The shade dissolves into quiet. The district is safe tonight.'
                : 'The shade overwhelms your aura. Regroup and try another approach.'}
            </Text>
            {button('PLAY AGAIN', startGame)}
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <View style={styles.pad}>
          <View style={styles.padMiddle}>
            {renderDirection('up', '▲')}
          </View>
          <View style={styles.padBottom}>
            {renderDirection('left', '◀')}
            <View style={styles.padCenter} />
            {renderDirection('right', '▶')}
          </View>
          <View style={styles.padMiddle}>
            {renderDirection('down', '▼')}
          </View>
        </View>
        <View style={styles.attackColumn}>
          <Text style={styles.attackHint}>HOLD TO MOVE</Text>
          <Pressable
            accessibilityLabel={`Pulse attack, ${PULSE_COST} aura`}
            accessibilityRole="button"
            onPress={pulse}
            style={({ pressed }) => [styles.pulseButton, pressed && styles.pulsePressed]}
          >
            <Text style={styles.pulseIcon}>✦</Text>
            <Text style={styles.pulseLabel}>PULSE</Text>
            <Text style={styles.pulseCost}>−{PULSE_COST} AURA</Text>
          </Pressable>
          <Text style={styles.attackHint}>TAP TO STRIKE</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>LANTERN WARDEN  /  FIELD UNIT 01</Text>
        <Text style={styles.footerText}>NO SIGNAL REQUIRED</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090d18',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
  },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    color: '#667389',
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: '700',
  },
  wordmark: {
    marginTop: 3,
    color: '#f3f5f8',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 2.4,
  },
  wordmarkAccent: {
    color: '#69e1d3',
  },
  liveBadge: {
    borderWidth: 1,
    borderColor: '#253345',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#69e1d3',
  },
  liveText: {
    color: '#a5b2c2',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  statusCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#222f42',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  enemyCard: {
    alignItems: 'flex-end',
  },
  statLabel: {
    color: '#8998ad',
    fontSize: 9,
    letterSpacing: 1.6,
    fontWeight: '700',
  },
  healthRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  healthPip: {
    width: 17,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#69e1d3',
  },
  enemyPip: {
    width: 17,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#c084fc',
  },
  emptyPip: {
    backgroundColor: '#30384a',
  },
  energyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 10,
    marginBottom: 10,
  },
  energyLabel: {
    color: '#69e1d3',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  energyTrack: {
    height: 5,
    flex: 1,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: '#202b3c',
  },
  energyFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#69e1d3',
  },
  energyValue: {
    width: 34,
    color: '#9eabba',
    fontSize: 9,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  arena: {
    flex: 1,
    minHeight: 250,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 18,
    borderColor: '#293247',
    borderWidth: 1,
    backgroundColor: '#101728',
  },
  arenaGrid: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.42,
    backgroundColor: 'transparent',
    borderColor: '#1d293b',
    borderWidth: 1,
  },
  orbit: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: '#26304a',
    borderRadius: 999,
  },
  orbitOne: {
    width: 330,
    height: 330,
    right: -120,
    top: '12%',
  },
  orbitTwo: {
    width: 220,
    height: 220,
    left: -100,
    bottom: '4%',
    borderColor: '#203446',
  },
  riftMark: {
    position: 'absolute',
    left: '50%',
    top: '49%',
    width: 94,
    height: 94,
    marginLeft: -47,
    marginTop: -47,
    borderWidth: 1,
    borderRadius: 48,
    borderColor: 'rgba(161, 130, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riftCore: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#b28cff',
    opacity: 0.6,
  },
  arenaCaption: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  arenaCaptionText: {
    color: '#5e6c84',
    fontSize: 8,
    letterSpacing: 1.6,
    fontWeight: '700',
  },
  hero: {
    position: 'absolute',
    width: HERO_SIZE,
    height: HERO_SIZE,
    borderRadius: HERO_SIZE / 2,
    backgroundColor: '#19353d',
    borderWidth: 2,
    borderColor: '#76f0dc',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#65e9d4',
    shadowOpacity: 0.48,
    shadowRadius: 13,
    elevation: 7,
  },
  heroCore: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#d1fff3',
  },
  heroMark: {
    position: 'absolute',
    width: 7,
    height: 7,
    top: 3,
    borderRadius: 4,
    backgroundColor: '#65e9d4',
  },
  spirit: {
    position: 'absolute',
    width: SPIRIT_SIZE,
    height: SPIRIT_SIZE,
    borderRadius: 15,
    backgroundColor: '#8f60c8',
    borderWidth: 1,
    borderColor: '#dfb9ff',
    transform: [{ rotate: '45deg' }],
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#b681ff',
    shadowOpacity: 0.42,
    shadowRadius: 14,
    elevation: 6,
  },
  spiritEye: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#fff2d6',
    transform: [{ rotate: '-45deg' }, { translateY: -3 }],
  },
  spiritMouth: {
    width: 12,
    height: 3,
    marginTop: 5,
    borderRadius: 2,
    backgroundColor: '#4b326c',
    transform: [{ rotate: '-45deg' }],
  },
  pulseRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderWidth: 2,
    borderColor: 'rgba(105, 225, 211, 0.78)',
    borderRadius: 60,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 28,
    backgroundColor: 'rgba(8, 12, 23, 0.92)',
  },
  titleKicker: {
    color: '#69e1d3',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2.2,
    marginBottom: 13,
  },
  title: {
    color: '#f4f3fa',
    fontSize: 31,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  bodyText: {
    color: '#a6b0c1',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 20,
    maxWidth: 310,
  },
  actionButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#69e1d3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedButton: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  actionButtonText: {
    color: '#071319',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  finePrint: {
    marginTop: 16,
    color: '#65728a',
    fontSize: 8,
    letterSpacing: 1.4,
  },
  controls: {
    minHeight: 154,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 3,
    paddingTop: 7,
  },
  pad: {
    width: 150,
    height: 142,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padMiddle: {
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padBottom: {
    width: 142,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  padButton: {
    width: 42,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#172235',
    borderWidth: 1,
    borderColor: '#2d3b52',
    alignItems: 'center',
    justifyContent: 'center',
  },
  padPressed: {
    backgroundColor: '#24404a',
    borderColor: '#69e1d3',
  },
  padCenter: {
    width: 36,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#111a2a',
    borderWidth: 1,
    borderColor: '#202d42',
  },
  padText: {
    color: '#c9d4e4',
    fontSize: 14,
    fontWeight: '700',
  },
  attackColumn: {
    minWidth: 132,
    alignItems: 'center',
    gap: 5,
  },
  attackHint: {
    color: '#738198',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  pulseButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: '#bda2ff',
    backgroundColor: '#352851',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#a57aff',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  pulsePressed: {
    backgroundColor: '#59417e',
    transform: [{ scale: 0.95 }],
  },
  pulseIcon: {
    color: '#e5d6ff',
    fontSize: 19,
    lineHeight: 21,
  },
  pulseLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  pulseCost: {
    marginTop: 3,
    color: '#c2addf',
    fontSize: 7,
    fontWeight: '700',
    letterSpacing: 1,
  },
  footer: {
    minHeight: 21,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    color: '#515d73',
    fontSize: 7,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
});
