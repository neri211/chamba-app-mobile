import { StripeProvider } from '@stripe/stripe-react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from 'react-native';

export const unstable_settings = {
  // 1. Le decimos a la app que su punto de anclaje es el login
  initialRouteName: 'login',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

 return (
    // Envolvemos TODO el proyecto (incluyendo el Theme) con la bóveda de Stripe
    <StripeProvider publishableKey="pk_test_51TIxDs2doURLKtYTEGIzPboXCCWEQQ6lvPh1MmCi2NPEG52pXaHYTyQXyanjyZLET4ILCZqLrva1NOhB8Y9n2vpu00FbkgrNUm">
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          {/* Registramos el cadenero (Login) como una pantalla sin encabezado */}
          <Stack.Screen name="login" options={{ headerShown: false }} />
          
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </StripeProvider>
  );
}