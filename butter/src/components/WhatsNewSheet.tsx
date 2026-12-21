import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, ScrollView } from 'react-native';
import { getMeta, setMeta } from '../db/queries';
import { APP_VERSION } from '../lib/version';
import { releasesSince, allReleases, releaseHeading } from '../lib/changelog';
import { RELEASES, Release, ChangeTag } from '../constants/changelog';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

const SEEN_KEY = 'whatsnew_seen_version'; // app_meta: last version whose notes were shown
const COACHMARK_KEY = 'coachmark_seen';   // set once the first-run tip is dismissed

type Props = {
  // Dev-only controlled mode: when provided, the sheet ignores its own gating and
  // shows releases on demand (no app_meta writes). Home mounts it uncontrolled.
  forceVisible?: boolean;
  onForceClose?: () => void;
  // Dev preview: simulate the user's last-seen version ('' = up to date, nothing shown).
  previewSeen?: string;
  // v1.7.0: launch-popup chaining — fires once this sheet is done for this launch
  // (shown-and-dismissed, or decided not to show). Never fires in dev mode.
  onSettled?: () => void;
  // v1.9.1: Settings → Patch notes. With forceVisible, list every release
  // (newest first) instead of only the ones newer than a floor.
  showAll?: boolean;
};

const TAG_META: Record<ChangeTag, { label: string; bg: string; fg: string }> = {
  new:    { label: 'New',    bg: '#E4F3EC', fg: '#3E8E72' },
  fix:    { label: 'Fix',    bg: '#E6EEF6', fg: '#3E6E9E' },
  change: { label: 'Change', bg: '#FBEFD6', fg: '#B07D1E' },
};

// Tapping the 🪙/🔥 chips, etc. don't trigger this — it fires itself on launch
// (from Home) when the app is newer than what the user last saw.
export default function WhatsNewSheet({ forceVisible, onForceClose, previewSeen, onSettled, showAll }: Props) {
  const controlled = forceVisible !== undefined;

  const [autoVisible, setAutoVisible] = useState(false);
  const [releases, setReleases] = useState<Release[]>([]);

  useEffect(() => {
    if (controlled) return; // dev drives visibility

    const seen = getMeta(SEEN_KEY);
    const coachmarkSeen = getMeta(COACHMARK_KEY) === '1';

    // Fresh install — or a missing marker — seeds silently, no popup. (The
    // one-time Phase 4 backfill for pre-popup users lived here; removed at the
    // end of Phase 5 as planned.)
    if (!coachmarkSeen || !seen) {
      setMeta(SEEN_KEY, APP_VERSION);
      onSettled?.();
      return;
    }

    const rels = releasesSince(seen);
    if (rels.length === 0) {
      setMeta(SEEN_KEY, APP_VERSION); // nothing new; advance the marker
      onSettled?.();
      return;
    }

    // Small delay so it appears after the screen settles (matches the coachmark).
    const t = setTimeout(() => {
      setReleases(rels);
      setAutoVisible(true);
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismiss = () => {
    if (controlled) {
      onForceClose?.();
      return;
    }
    setMeta(SEEN_KEY, APP_VERSION);
    setAutoVisible(false);
    onSettled?.();
  };

  // In dev (controlled) mode, simulate the chosen last-seen version.
  const previewFloor = previewSeen || APP_VERSION;

  const visible = controlled ? !!forceVisible : autoVisible;
  const shown = controlled ? (showAll ? allReleases() : releasesSince(previewFloor)) : releases;

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismiss}>
      <Pressable style={styles.overlay} onPress={dismiss}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.emoji}>{showAll ? '📜' : '🎉'}</Text>
          <Text style={styles.title}>{showAll ? 'Patch notes' : "What's new"}</Text>
          <Text style={styles.subtitle}>
            {showAll
              ? 'Every update, newest first 🧈'
              : shown.length === 0
                ? "You're all caught up — nothing new 🧈"
                : 'Here’s what changed since you were last here 🧈'}
          </Text>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {shown.map(rel => (
              <View key={rel.version} style={styles.section}>
                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>{rel.title}</Text>
                  <Text style={styles.sectionVer}>{releaseHeading(rel)}</Text>
                </View>
                {rel.items.map((item, i) => (
                  <View key={i} style={styles.itemRow}>
                    <View style={[styles.pill, { backgroundColor: TAG_META[item.tag].bg }]}>
                      <Text style={[styles.pillText, { color: TAG_META[item.tag].fg }]}>
                        {TAG_META[item.tag].label}
                      </Text>
                    </View>
                    <Text style={styles.itemText}>{item.text}</Text>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>

          <Pressable style={styles.button} onPress={dismiss}>
            <Text style={styles.buttonText}>Got it!</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    maxHeight: '80%',
    ...cardShadow,
  },

  emoji: { fontSize: 36 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown, marginTop: 2 },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, textAlign: 'center', marginTop: 4, marginBottom: 10, lineHeight: 19 },

  scroll: { alignSelf: 'stretch' },
  scrollBody: { paddingVertical: 4, gap: 18 },

  section: { gap: 8 },
  sectionHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 8 },
  sectionTitle: { fontFamily: fonts.displaySemi, fontSize: 16, color: colors.textBrown },
  sectionVer: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft },

  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  pill: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, marginTop: 1 },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.3 },
  itemText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.textBrown, lineHeight: 19 },

  button: {
    backgroundColor: colors.butter,
    borderRadius: radius.pill,
    paddingHorizontal: 36,
    paddingVertical: 11,
    marginTop: 16,
  },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
});
