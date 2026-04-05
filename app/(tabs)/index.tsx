import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();

  // Lista de oficios (Puedes agregar más si los tienes en tu base de datos)
  const oficios = [
    { id: 1, nombre: 'Plomería', icono: 'pipe-wrench', color: '#007BFF' },
    { id: 2, nombre: 'Electricidad', icono: 'lightning-bolt', color: '#FFC107' },
    { id: 3, nombre: 'Carpintería', icono: 'saw-blade', color: '#8D6E63' },
    { id: 4, nombre: 'Limpieza', icono: 'broom', color: '#4CAF50' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>¿Qué necesitas hoy?</Text>
        <Text style={styles.subtitulo}>Encuentra expertos cerca de ti</Text>
      </View>

      <FlatList
        data={oficios}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.lista}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.tarjeta}
            // Al tocar, nos lleva a tu pantalla del mapa (buscar.tsx)
            onPress={() => router.push(`/buscar?idOficio=${item.id}&nombreOficio=${item.nombre}`)}
          >
            <MaterialCommunityIcons name={item.icono as any} size={50} color={item.color} />
            <Text style={styles.textoTarjeta}>{item.nombre}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F8' },
  header: { padding: 20, paddingTop: 60, backgroundColor: '#333' },
  titulo: { fontSize: 28, fontWeight: 'bold', color: 'white' },
  subtitulo: { fontSize: 16, color: '#AAA', marginTop: 5 },
  lista: { padding: 10 },
  tarjeta: { 
    flex: 1, 
    backgroundColor: 'white', 
    margin: 10, 
    padding: 25, 
    borderRadius: 15, 
    alignItems: 'center', 
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  textoTarjeta: { marginTop: 15, fontSize: 16, fontWeight: 'bold', color: '#333' }
});