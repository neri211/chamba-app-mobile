import 'fast-text-encoding';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert, Button } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Client } from '@stomp/stompjs';
import { useStripe } from '@stripe/stripe-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function MisTrabajosScreen() {
  const router = useRouter();
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtroActual, setFiltroActual] = useState<'PENDIENTE' | 'ACEPTADO'>('PENDIENTE');
  
  const [miId, setMiId] = useState<number | null>(null);
 
  // <-- ⚠️ PON TU IP AQUÍ ⚠️
  const miIP = "192.168.5.249"; 
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const cargarSolicitudes = async () => {
    try {
      const idGuardado = await AsyncStorage.getItem('usuarioId');
      const tokenGuardado = await AsyncStorage.getItem('userToken'); 
      
      const idReal = idGuardado ? parseInt(idGuardado) : 1; 
      setMiId(idReal);

      const response = await fetch(`http://${miIP}:8080/api/solicitudes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenGuardado}`
        }
      });
      
      if (!response.ok) {
        const textoError = await response.text();
        console.error("🚨 ESTO RESPONDIÓ JAVA 🚨:", response.status, textoError);
        Alert.alert("Error del Servidor", `Código: ${response.status}`);
        setCargando(false);
        return; 
      }

      const data = await response.json();
      
      const misTrabajos = data.filter((sol: any) => 
        sol.profesional && sol.profesional.id_profesional === idReal && 
        (sol.estado === 'PENDIENTE' || sol.estado === 'ACEPTADO')
      );
      
      setSolicitudes(misTrabajos);
    } catch (error) {
      console.error("Error al cargar trabajos:", error);
    } finally {
      setCargando(false);
    }
  };

  const procesarCobro = async (montoCobro: number) => {
    try {
      const response = await fetch(`http://${miIP}:8080/api/pagos/crear-intencion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ monto: montoCobro })
      });
      
      const data = await response.json();
      
      if (!data.clientSecret) {
        Alert.alert("Error", "El servidor no devolvió el secreto de pago.");
        return;
      }

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Chamba App',
        paymentIntentClientSecret: data.clientSecret,
        allowsDelayedPaymentMethods: true,
        defaultBillingDetails: {
          name: 'Cliente de Prueba',
        }
      });

      if (initError) {
        Alert.alert("Error al abrir bóveda", initError.message);
        return;
      }

      const { error: paymentError } = await presentPaymentSheet();

      if (paymentError) {
        Alert.alert("Pago cancelado", "El cliente no terminó de pagar.");
      } else {
        Alert.alert("¡DINERO RECIBIDO! 💸", "El cobro de prueba fue un éxito total.");
      }

    } catch (error) {
      console.error("Error en el pago:", error);
      Alert.alert("Error de conexión", "No se pudo conectar con el servidor de pagos.");
    }
  };

  useEffect(() => {
    cargarSolicitudes();

    const clienteEstomp = new Client({
      brokerURL: `ws://${miIP}:8080/ws`, 
      forceBinaryWSFrames: true, 
      appendMissingNULLonIncoming: true,
      debug: (str) => {
        console.log("📡 STOMP RAYOS X: ", str);
      },
      onConnect: () => {
        console.log("✅ ¡Conectado al tubo de WebSockets!");
        clienteEstomp.subscribe('/topic/nuevas-chambas', (mensaje) => {
          console.log("Mensaje recibido:", mensaje.body);
          Alert.alert("¡Atención!", "Alguien cerca de ti acaba de pedir un plomero.");
          cargarSolicitudes(); 
        });
      },
      onWebSocketError: (error) => {
        console.error("Error del WebSocket:", error);
      }
    });

    clienteEstomp.activate();

    return () => {
      clienteEstomp.deactivate();
    };
  }, []);

  const cambiarEstadoTrabajo = async (idSolicitud: number, nuevoEstado: string) => {
    try {
      const response = await fetch(`http://${miIP}:8080/api/solicitudes/${idSolicitud}/estado?nuevoEstado=${nuevoEstado}`, {
        method: 'PUT'
      });

      if (response.ok) {
        if (nuevoEstado === 'ACEPTADO') {
          Alert.alert("¡En camino!", "Revisa la pestaña 'En Curso' para ver los detalles.");
          setFiltroActual('ACEPTADO');
        } else if (nuevoEstado === 'FINALIZADO') {
          Alert.alert("¡Excelente trabajo!", "El pago ha sido procesado.");
        }
        cargarSolicitudes(); 
      } else {
        Alert.alert("Error", "No se pudo actualizar la orden.");
      }
    } catch (error) {
      Alert.alert("Error de conexión", "No se pudo contactar al servidor.");
    }
  };

  const trabajosMostrados = solicitudes.filter(sol => sol.estado === filtroActual);

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.tarjeta}>
      <View style={styles.encabezadoTarjeta}>
        <MaterialCommunityIcons 
          name={item.estado === 'PENDIENTE' ? "alert-circle-outline" : "hammer-wrench"} 
          size={24} 
          color={item.estado === 'PENDIENTE' ? "#FF9800" : "#007BFF"} 
        />
        <Text style={[styles.estadoTexto, { color: item.estado === 'PENDIENTE' ? "#FF9800" : "#007BFF" }]}>
          {item.estado === 'PENDIENTE' ? 'NUEVO' : 'EN CURSO'}
        </Text>
      </View>
      
      <Text style={styles.oficioTitulo}>Servicio de {item.oficio.nombreOficio}</Text>
      <Text style={styles.descripcionProblema}>"{item.descripcionProblema}"</Text>

      {item.estado === 'ACEPTADO' && (
        <View style={styles.direccionContainer}>
          <MaterialCommunityIcons name="map-marker" size={20} color="#E53935" />
          <Text style={styles.direccionTexto}>Lat: {item.latitudServicio}, Lng: {item.longitudServicio}</Text>
        </View>
      )}

      {item.estado === 'PENDIENTE' ? (
        <TouchableOpacity style={styles.btnAceptar} onPress={() => cambiarEstadoTrabajo(item.id_solicitud, 'ACEPTADO')}>
          <MaterialCommunityIcons name="check-decagram" size={20} color="white" style={{marginRight: 8}} />
          <Text style={styles.textoBoton}>Aceptar Chamba</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.btnFinalizar} onPress={() => cambiarEstadoTrabajo(item.id_solicitud, 'FINALIZADO')}>
          <MaterialCommunityIcons name="cash-check" size={20} color="white" style={{marginRight: 8}} />
          <Text style={styles.textoBoton}>Cobrar y Finalizar</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const cerrarSesion = async () => {
    try {
      await AsyncStorage.removeItem('usuarioId');
      await AsyncStorage.removeItem('usuarioNombre');
      router.replace('/login'); 
    } catch (error) {
      Alert.alert("Error", "No se pudo cerrar la sesión.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerFila}>
          <Text style={styles.titulo}>Mis Trabajos</Text>
          <TouchableOpacity onPress={cerrarSesion} style={styles.btnSalir}>
            <MaterialCommunityIcons name="logout" size={24} color="#FF6B6B" />
          </TouchableOpacity>
        </View>

        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tabBoton, filtroActual === 'PENDIENTE' && styles.tabActivo]}
            onPress={() => setFiltroActual('PENDIENTE')}
          >
            <Text style={[styles.tabTexto, filtroActual === 'PENDIENTE' && styles.tabTextoActivo]}>Nuevos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBoton, filtroActual === 'ACEPTADO' && styles.tabActivo]}
            onPress={() => setFiltroActual('ACEPTADO')}
          >
            <Text style={[styles.tabTexto, filtroActual === 'ACEPTADO' && styles.tabTextoActivo]}>En Curso</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* <-- NUESTRO BOTÓN MÁGICO DE PRUEBA INTEGRADO AQUÍ --> */}
      <View style={{ margin: 20 }}>
        <Button title="Cobrar $500 (Prueba)" onPress={() => procesarCobro(500)} />
      </View>
      {/* <-- FIN DEL BOTÓN --> */}

      {cargando ? (
        <ActivityIndicator size="large" color="#007BFF" style={{ marginTop: 50 }} />
      ) : trabajosMostrados.length === 0 ? (
        <View style={styles.vacioContainer}>
          <MaterialCommunityIcons name={filtroActual === 'PENDIENTE' ? "coffee" : "check-all"} size={60} color="#CCC" />
          <Text style={styles.textoVacio}>
            {filtroActual === 'PENDIENTE' ? "No hay trabajos nuevos." : "No tienes trabajos en curso."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={trabajosMostrados}
          keyExtractor={(item) => item.id_solicitud.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
        />
      )}
    </View>
  );
} // <--- ¡AQUÍ ESTÁ LA LLAVE MÁGICA QUE FALTABA! ---

// LOS ESTILOS VAN AFUERA DE LA FUNCIÓN
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F8' },
  header: { paddingTop: 60, backgroundColor: '#333' },
  titulo: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  headerFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 },
  btnSalir: { padding: 5 },
  tabsContainer: { flexDirection: 'row', backgroundColor: '#222' },
  tabBoton: { flex: 1, paddingVertical: 15, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActivo: { borderBottomColor: '#007BFF', backgroundColor: '#333' },
  tabTexto: { color: '#888', fontSize: 16, fontWeight: 'bold' },
  tabTextoActivo: { color: '#007BFF' },
  lista: { padding: 20 },
  tarjeta: { backgroundColor: 'white', padding: 20, borderRadius: 15, marginBottom: 15, elevation: 4 },
  encabezadoTarjeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  estadoTexto: { fontSize: 14, fontWeight: 'bold', marginLeft: 5, flex: 1 },
  oficioTitulo: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  descripcionProblema: { fontSize: 16, color: '#555', fontStyle: 'italic', marginBottom: 15, backgroundColor: '#F9F9F9', padding: 10, borderRadius: 8 },
  direccionContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF0F0', padding: 10, borderRadius: 8, marginBottom: 15 },
  direccionTexto: { marginLeft: 5, color: '#D32F2F', fontSize: 14, fontWeight: '500' },
  btnAceptar: { flexDirection: 'row', backgroundColor: '#28A745', padding: 15, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  btnFinalizar: { flexDirection: 'row', backgroundColor: '#673AB7', padding: 15, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  textoBoton: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  vacioContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  textoVacio: { fontSize: 18, color: '#666', marginTop: 15, fontWeight: 'bold' }
});