import { Stack } from 'expo-router';

export default function SmoothStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'ios_from_right',
        animationDuration: 300,
        gestureEnabled: true,
      }}
    />
  );
}
