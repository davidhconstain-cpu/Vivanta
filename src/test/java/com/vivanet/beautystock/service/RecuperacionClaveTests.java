package com.vivanet.beautystock.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;

import com.vivanet.beautystock.entity.Administrador;
import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.repository.AdministradorRepository;

/** El enlace para recuperar la contrasena: una sola vez, con vencimiento y con limite de envios. */
class RecuperacionClaveTests {

    private final BCryptPasswordEncoder cifrado = new BCryptPasswordEncoder(4);
    private final CorreoService correo = mock(CorreoService.class);
    private Administrador admin;
    private AdministradorService administradores;
    private RecuperacionClaveService servicio;

    @SuppressWarnings("unchecked")
    private final FindByIndexNameSessionRepository<Session> sesiones = mock(FindByIndexNameSessionRepository.class);

    @BeforeEach
    void preparar() {
        admin = new Administrador("admin", cifrado.encode("anterior-123"), cifrado.encode("anterior-123"));
        AdministradorRepository repo = mock(AdministradorRepository.class);
        when(repo.findFirstByOrderByIdAsc()).thenReturn(Optional.of(admin));
        when(sesiones.findByPrincipalName("admin")).thenReturn(Map.of("s1", mock(Session.class)));
        administradores = new AdministradorService(repo, cifrado, sesiones, "admin", "anterior-123");
        ConfiguracionService config = mock(ConfiguracionService.class);
        when(config.obtener()).thenReturn(mock(Configuracion.class));
        when(correo.activo()).thenReturn(true);
        when(correo.enviar(any(), any(), any(), any())).thenReturn(true);
        servicio = new RecuperacionClaveService(administradores, config, correo, "duena@ejemplo.test", "https://tienda.test/");
    }

    private String codigoEnviado() {
        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(anyString(), eq("duena@ejemplo.test"), anyString(), html.capture());
        String t = html.getValue();
        String marca = "https://tienda.test/clave.html#";
        int i = t.indexOf(marca) + marca.length();
        return t.substring(i, t.indexOf('"', i));
    }

    @Test
    void elEnlaceCambiaLaClaveUnaSolaVezYCierraLasSesiones() {
        servicio.enviarEnlace();
        String codigo = codigoEnviado();
        assertFalse(admin.getRecuperacionHash().contains(codigo));
        servicio.restablecer(codigo, "nueva-clave-1", "nueva-clave-1");
        assertTrue(cifrado.matches("nueva-clave-1", admin.getClaveHash()));
        assertNull(admin.getRecuperacionHash());
        verify(sesiones).deleteById("s1");
        assertThrows(NegocioException.class, () -> servicio.restablecer(codigo, "otra-clave-2", "otra-clave-2"));
        assertTrue(cifrado.matches("nueva-clave-1", admin.getClaveHash()));
    }

    @Test
    void rechazaCodigoFalsoVencidoOSinPedir() {
        assertThrows(NegocioException.class, () -> servicio.restablecer("", "nueva-clave-1", "nueva-clave-1"));
        assertThrows(NegocioException.class, () -> servicio.restablecer(null, "nueva-clave-1", "nueva-clave-1"));
        servicio.enviarEnlace();
        String codigo = codigoEnviado();
        assertThrows(NegocioException.class, () -> servicio.restablecer(codigo + "x", "nueva-clave-1", "nueva-clave-1"));
        admin.permitirRecuperacion(admin.getRecuperacionHash(), LocalDateTime.now().minusSeconds(1));
        assertThrows(NegocioException.class, () -> servicio.restablecer(codigo, "nueva-clave-1", "nueva-clave-1"));
        assertTrue(cifrado.matches("anterior-123", admin.getClaveHash()));
    }

    @Test
    void unaClaveMalEscritaNoGastaElEnlace() {
        servicio.enviarEnlace();
        String codigo = codigoEnviado();
        assertThrows(NegocioException.class, () -> servicio.restablecer(codigo, "corta", "corta"));
        assertThrows(NegocioException.class, () -> servicio.restablecer(codigo, "nueva-clave-1", "distinta-1"));
        servicio.restablecer(codigo, "nueva-clave-1", "nueva-clave-1");
        assertTrue(cifrado.matches("nueva-clave-1", admin.getClaveHash()));
    }

    @Test
    void noEnviaDosSeguidosPeroDejaReintentarSiFallo() {
        when(correo.enviar(any(), any(), any(), any())).thenReturn(false, true);
        assertThrows(NegocioException.class, servicio::enviarEnlace);
        servicio.enviarEnlace();
        assertThrows(NegocioException.class, servicio::enviarEnlace);
        verify(correo, times(2)).enviar(any(), any(), any(), any());
    }

    @Test
    void ocultaElCorreo() {
        assertEquals("du•••@ejemplo.test", servicio.destinoOculto());
    }
}
