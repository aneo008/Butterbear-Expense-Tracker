import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Baloo2_600SemiBold, Baloo2_700Bold } from '@expo-google-fonts/baloo-2';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold } from '@expo-google-fonts/nunito';
import { initDatabase } from '../src/db/database';
import { backfillClaimedChests, getStorageStatus } from '../src/db/queries';
import { reloadIfStale } from '../src/lib/staleness';
import { useExpenseStore } from '../src/store/useExpenseStore';
import { DialogHost } from '../src/lib/dialog';
import DevBanner from '../src/components/DevBanner';
import SaveWarningBanner from '../src/components/SaveWarningBanner';
import RecoveryScreen from '../src/components/RecoveryScreen';
import { colors } from '../src/constants/theme';

export default function RootLayout() {
  const loadData = useExpenseStore(s => s.loadData);
  const [dataReady, setDataReady] = useState(false);
  // v1.8.0: stored data couldn't be read — show RecoveryScreen until the user decides.
  const [recovering, setRecovering] = useState(false);

  const [fontsLoaded] = useFonts({
    Baloo2_600SemiBold,
    Baloo2_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  useEffect(() => {
    // On web, check for a stale cached bundle BEFORE touching localStorage — an old
    // bundle's initWebStore() doesn't know about fields added since it was built,
    // and would silently drop them on its next persist(). See staleness.web.ts.
    reloadIfStale().then(reloading => {
      if (reloading) return; // hard reload in flight; don't touch localStorage this session
      initDatabase().then(() => {
        if (getStorageStatus() === 'unreadable') {
          // Don't run anything that saves: RecoveryScreen asks the user first.
          setRecovering(true);
          setDataReady(true);
          return;
        }
        finishStartup();
      });
    });
  }, []);

  // Normal startup after the data is readable (or after the user resolved it).
  function finishStartup() {
    // If the app was closed mid dev-sandbox, revert to real data before loading.
    useExpenseStore.getState().recoverDevOrphan();
    // Then (once ever) record milestones passed before the claimed-chest ledger
    // existed, so v1.7.2 can't re-offer a gift that was already paid. Must run
    // after recoverDevOrphan so it writes to REAL data, not a sandbox.
    backfillClaimedChests();
    loadData();
    setDataReady(true);
  }

  // Hold render until fonts are ready AND data has loaded, so text doesn't flash in
  // a system font and there's no flash of empty UI while a stale-bundle reload/data
  // load is in flight.
  if (!fontsLoaded || !dataReady) {
    return <View style={{ flex: 1, backgroundColor: colors.bgCream }} />;
  }

  if (recovering) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <RecoveryScreen
          onResolved={() => {
            setRecovering(false);
            finishStartup();
          }}
        />
        <DialogHost />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      {/* In-flow banner: when the dev sandbox is active it sits above all screens
          and pushes them down (no overlap); renders nothing otherwise. */}
      <DevBanner />
      <SaveWarningBanner />
      <Stack screenOptions={{ headerShown: false }} />
      <DialogHost />
    </GestureHandlerRootView>
  );
}
