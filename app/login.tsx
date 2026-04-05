import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  // Estados para guardar lo que el usuario escribe
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const router = useRouter();

  const iniciarSesion = async () => {
    try {
      const miIP =  "192.168.5.249"; // <-- ⚠️ PON TU IP AQUÍ ⚠️
      
      const response = await fetch(`http://${miIP}:8080/api/profesionales/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email.trim(), 
          password: password 
        })
      });
if (response.ok) {
        // 1. Recibimos el nuevo paquete (que trae el token y los datos)
        const respuestaJava = await response.json();
        
        // 2. <-- NUEVO: Guardamos el GAFETE en la memoria del celular
        await AsyncStorage.setItem('userToken', respuestaJava.token);
        
        // 3. <-- CORRECCIÓN: Ahora el ID y el nombre están dentro de "profesional"
        await AsyncStorage.setItem('usuarioId', respuestaJava.profesional.id_profesional.toString());
        await AsyncStorage.setItem('usuarioNombre', respuestaJava.profesional.nombre);
        
        Alert.alert("¡Bienvenido!", `Hola de nuevo, ${respuestaJava.profesional.nombre}`, [
          { 
            text: "Entrar", 
            onPress: () => router.replace('/(tabs)') 
          }
        ]);
      } else if (response.status === 401) {
        // ... (el resto de tus errores se quedan igual)
        Alert.alert("Error", "La contraseña es incorrecta.");
      } else if (response.status === 404) {
        Alert.alert("Error", "No existe ninguna cuenta con ese correo.");
      }
    } catch (error) {
      Alert.alert("Error de conexión", "No pudimos contactar al servidor.");
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerCirculo} />
      
      <View style={styles.logoContainer}>
        <MaterialCommunityIcons name="tools" size={80} color="#007BFF" />
        <Text style={styles.tituloApp}>Chamba App</Text>
        <Text style={styles.subtitulo}>Inicia sesión para empezar a trabajar</Text>
      </View>

      <View style={styles.formulario}>
        <View style={styles.inputContainer}>
          <MaterialCommunityIcons name="email-outline" size={24} color="#666" style={styles.iconoInput} />
          <TextInput 
            style={styles.input}
            placeholder="roberto.plomero@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputContainer}>
          <MaterialCommunityIcons name="lock-outline" size={24} color="#666" style={styles.iconoInput} />
          <TextInput 
            style={styles.input}
            placeholder="Tu contraseña"
            secureTextEntry={true} // Oculta la contraseña con puntitos
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {/* Botón conectado a nuestra función */}
        <TouchableOpacity style={styles.btnIngresar} onPress={iniciarSesion}>
          <Text style={styles.textoBtn}>Ingresar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  headerCirculo: { position: 'absolute', top: -100, right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: '#E1EFFF' },
  logoContainer: { alignItems: 'center', marginTop: 100, marginBottom: 50 },
  tituloApp: { fontSize: 32, fontWeight: 'bold', color: '#333', marginTop: 15 },
  subtitulo: { fontSize: 16, color: '#666', marginTop: 5 },
  formulario: { paddingHorizontal: 30 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, marginBottom: 20, paddingHorizontal: 15, height: 60, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  iconoInput: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: '#333' },
  btnIngresar: { backgroundColor: '#007BFF', height: 60, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  textoBtn: { color: 'white', fontSize: 18, fontWeight: 'bold' }
});