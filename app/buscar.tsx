import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";

export default function BuscarScreen() {
  const { idOficio, nombreOficio } = useLocalSearchParams();
  const router = useRouter(); // Para navegar de regreso al inicio al terminar

  const [profesionales, setProfesionales] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  // <-- NUEVOS ESTADOS para la ventana de contratación
  const [profesionalSeleccionado, setProfesionalSeleccionado] = useState<
    any | null
  >(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [descripcionProblema, setDescripcionProblema] = useState("");

  // Ubicación del cliente (simulada)
  const latCliente = 19.432608;
  const lngCliente = -99.133209;

  const buscarExpertos = async () => {
    try {
      const miIP = "192.168.5.249"// <-- ⚠️ PON TU IP AQUÍ ⚠️
      const url = `http://${miIP}:8080/api/profesionales/buscar?idOficio=${idOficio}&latitud=${latCliente}&longitud=${lngCliente}&radioKm=5`;

      const response = await fetch(url);
      const data = await response.json();
      setProfesionales(data);
    } catch (error) {
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    buscarExpertos();
  }, []);

  // <-- NUEVA FUNCIÓN: Al tocar el pin de un trabajador
  const alTocarProfesional = (prof: any) => {
    setProfesionalSeleccionado(prof);
    setModalVisible(true);
  };

  // <-- NUEVA FUNCIÓN: Enviar la solicitud a Spring Boot
  const solicitarServicio = async () => {
    if (!descripcionProblema.trim()) {
      Alert.alert("Error", "Por favor describe el problema brevemente.");
      return;
    }

    try {
      const miIP = "192.168.5.249"; // <-- ⚠️ PON TU IP AQUÍ TAMBIÉN ⚠️

      // Armamos el mismo JSON que probamos ayer en Insomnia
      const nuevaSolicitud = {
        cliente: { id_cliente: 1 }, // Asumimos que somos Carlos (ID 1)
        profesional: { id_profesional: profesionalSeleccionado.id_profesional },
        oficio: { id_oficio: idOficio },
        descripcionProblema: descripcionProblema,
        latitudServicio: latCliente,
        longitudServicio: lngCliente,
      };

      const response = await fetch(`http://${miIP}:8080/api/solicitudes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevaSolicitud),
      });

      if (response.ok) {
        setModalVisible(false);
        setDescripcionProblema("");
        Alert.alert("¡Éxito!", "Tu solicitud ha sido enviada al profesional.", [
          { text: "OK", onPress: () => router.push("/") }, // Lo regresamos al menú principal
        ]);
      } else {
        Alert.alert("Error", "Hubo un problema al crear la solicitud.");
      }
    } catch (error) {
      Alert.alert("Error de conexión", "No se pudo contactar al servidor.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Buscando: {nombreOficio}</Text>
        <Text style={styles.subtitulo}>
          {cargando
            ? "Rastreando la zona..."
            : `Encontramos ${profesionales.length} experto(s) cerca`}
        </Text>
      </View>

      {cargando ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#007BFF" />
        </View>
      ) : (
        <MapView
          style={styles.mapa}
          initialRegion={{
            latitude: latCliente,
            longitude: lngCliente,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {profesionales.map((prof) => {
            if (!prof) return null;

            return (
              <Marker
                key={prof.id_profesional.toString()}
                coordinate={{
                  latitude: prof.latitudActual,
                  longitude: prof.longitudActual,
                }}
                title={`${prof.nombre} ${prof.apellidos}`}
                description={`⭐ ${prof.calificacionPromedio} - Toca para contratar`}
                // <-- CUANDO TOQUEN EL PIN, ABRIMOS LA VENTANA
                onCalloutPress={() => alTocarProfesional(prof)}
              />
            );
          })}
        </MapView>
      )}

      {/* <-- NUEVA VENTANA EMERGENTE (MODAL) PARA PEDIR EL SERVICIO */}
      <Modal visible={modalVisible} transparent={true} animationType="slide">
        <View style={styles.modalFondo}>
          <View style={styles.modalCaja}>
            <Text style={styles.modalTitulo}>
              Contratar a {profesionalSeleccionado?.nombre}
            </Text>
            <Text style={styles.modalSubtitulo}>
              Describe el problema que tienes:
            </Text>

            <TextInput
              style={styles.inputTexto}
              placeholder="Ej. Se rompió un tubo en el baño..."
              multiline={true}
              numberOfLines={4}
              value={descripcionProblema}
              onChangeText={setDescripcionProblema}
            />

            <View style={styles.modalBotones}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.textoBtnCancelar}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSolicitar}
                onPress={solicitarServicio}
              >
                <Text style={styles.textoBtnSolicitar}>Enviar Solicitud</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  header: { padding: 20, paddingTop: 60, backgroundColor: "#007BFF" },
  titulo: { fontSize: 24, fontWeight: "bold", color: "white" },
  subtitulo: { fontSize: 16, color: "#D1E6FF", marginTop: 5 },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  mapa: { flex: 1 },

  // Estilos del Modal
  modalFondo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalCaja: {
    backgroundColor: "white",
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalTitulo: { fontSize: 22, fontWeight: "bold", marginBottom: 10 },
  modalSubtitulo: { fontSize: 16, color: "#666", marginBottom: 15 },
  inputTexto: {
    backgroundColor: "#F4F6F8",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    textAlignVertical: "top",
    minHeight: 100,
    marginBottom: 20,
  },
  modalBotones: { flexDirection: "row", justifyContent: "space-between" },
  btnCancelar: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    marginRight: 10,
    backgroundColor: "#FFE6E6",
    alignItems: "center",
  },
  textoBtnCancelar: { color: "#FF3333", fontWeight: "bold", fontSize: 16 },
  btnSolicitar: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    marginLeft: 10,
    backgroundColor: "#007BFF",
    alignItems: "center",
  },
  textoBtnSolicitar: { color: "white", fontWeight: "bold", fontSize: 16 },
});
