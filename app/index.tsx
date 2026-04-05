import { Redirect } from 'expo-router';

// Este archivo es como un policía de tránsito. 
// En cuanto abres la app, te desvía inmediatamente al Login.
export default function Index() {
  return <Redirect href="/login" />;
}