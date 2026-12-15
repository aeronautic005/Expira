import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SettingsProvider } from './src/context/SettingsContext';
import { InventoryProvider } from './src/context/InventoryContext';
import { PhoneFrame } from './src/components/PhoneFrame';
import { FloatingNavBar } from './src/components/FloatingNavBar';
import { SplashScreen } from './src/components/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { WelcomeAuthScreen } from './src/screens/WelcomeAuthScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LocationDetailScreen } from './src/screens/LocationDetailScreen';
import { ProductDetailScreen } from './src/screens/ProductDetailScreen';
import { ReportsScreen } from './src/screens/ReportsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { QuickAddModal } from './src/screens/QuickAddModal';

function ExpiraShell() {
  const { colors, isDark } = useTheme();
  const { user, loading } = useAuth();

  const [showSplash, setShowSplash] = useState(true);
  const [introDone, setIntroDone] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [restockProduct, setRestockProduct] = useState(null);

  if (showSplash || loading) {
    return (
      <PhoneFrame screenBg={isDark ? '#161913' : '#3B4431'}>
        <StatusBar style="light" />
        <SplashScreen onFinish={() => setShowSplash(false)} />
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaView
        edges={user ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
        style={[styles.safe, { backgroundColor: colors.background }]}
      >
        {!user ? (
          !introDone ? (
            <OnboardingScreen onFinish={() => setIntroDone(true)} />
          ) : (
            <WelcomeAuthScreen />
          )
        ) : (
          <View style={styles.main}>
            {selectedItem ? (
              <ProductDetailScreen
                item={selectedItem}
                onBack={() => setSelectedItem(null)}
              />
            ) : selectedLocation ? (
              <LocationDetailScreen
                location={selectedLocation}
                onBack={() => setSelectedLocation(null)}
                onSelectItem={(item) => setSelectedItem(item)}
              />
            ) : activeTab === 'dashboard' ? (
              <DashboardScreen
                onOpenLocation={(loc) => setSelectedLocation(loc)}
                onOpenExpiring={() => setActiveTab('expiring')}
                onSelectItem={(item) => setSelectedItem(item)}
                onRestockProduct={(product) => {
                  setRestockProduct(product);
                  setShowQuickAdd(true);
                }}
              />
            ) : activeTab === 'expiring' ? (
              <LocationDetailScreen
                location={null}
                onBack={null}
                onSelectItem={(item) => setSelectedItem(item)}
              />
            ) : activeTab === 'reports' ? (
              <ReportsScreen
                onSelectItem={(item) => setSelectedItem(item)}
                onOpenLocation={(loc) => setSelectedLocation(loc)}
              />
            ) : (
              <SettingsScreen />
            )}

            <FloatingNavBar
              activeTab={selectedLocation || selectedItem ? 'dashboard' : activeTab}
              onSelectTab={(tab) => {
                setSelectedItem(null);
                setSelectedLocation(null);
                setActiveTab(tab);
              }}
              onPressAdd={() => {
                setRestockProduct(null);
                setShowQuickAdd(true);
              }}
            />

            <QuickAddModal
              visible={showQuickAdd}
              defaultLocationId={selectedLocation?.id || null}
              initialProduct={restockProduct}
              onClose={() => {
                setShowQuickAdd(false);
                setRestockProduct(null);
              }}
            />
          </View>
        )}
      </SafeAreaView>
    </PhoneFrame>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>
            <InventoryProvider>
              <ExpiraShell />
            </InventoryProvider>
          </AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  main: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
