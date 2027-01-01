package com.vivanet.beautystock.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.vivanet.beautystock.entity.Configuracion;

/**
 * "Olvide mi contrasena": envia un enlace al correo de recuperacion para poner una nueva.
 * - El correo es siempre el de RECUPERACION_CORREO: quien pide el enlace no puede escoger a donde llega.
 * - El enlace sirve una sola vez y vence en 30 minutos; en la base solo queda su huella.
 * - Hay un limite de envios para que nadie llene el buzon ni gaste los correos del dia.
 */
@Service
public class RecuperacionClaveService {

    private static final Logger log = LoggerFactory.getLogger(RecuperacionClaveService.class);
    static final Duration VIGENCIA = Duration.ofMinutes(30);
    static final Duration ESPERA = Duration.ofMinutes(2);
    static final int MAXIMO_POR_DIA = 10;

    private final AdministradorService administrador;
    private final ConfiguracionService configuracion;
    private final CorreoService correo;
    private final String destino;
    private final String direccionApp;
    private final SecureRandom azar = new SecureRandom();

    private LocalDateTime ultimoEnvio;
    private LocalDate dia;
    private int enviadosHoy;

    public RecuperacionClaveService(AdministradorService administrador, ConfiguracionService configuracion,
            CorreoService correo, @Value("${RECUPERACION_CORREO:}") String destino,
            // Render llena RENDER_EXTERNAL_URL solo. No se usa la direccion de la peticion porque se puede falsificar.
            @Value("${APP_URL:${RENDER_EXTERNAL_URL:http://localhost:${PORT:8080}}}") String direccionApp) {
        this.administrador = administrador;
        this.configuracion = configuracion;
        this.correo = correo;
        this.destino = destino.trim();
        this.direccionApp = direccionApp.trim().replaceAll("/+$", "");
    }

    public boolean disponible() {
        return correo.activo() && !destino.isEmpty();
    }

    /** Correo a medias (vi•••@gmail.com): orienta a la duena sin revelarlo a cualquiera. */
    public String destinoOculto() {
        int arroba = destino.indexOf('@');
        return arroba < 1 ? "" : destino.substring(0, Math.min(2, arroba)) + "•••" + destino.substring(arroba);
    }

    public synchronized void enviarEnlace() {
        if (!disponible()) {
            throw new NegocioException("La recuperación por correo todavía no está configurada.");
        }
        LocalDateTime ahora = LocalDateTime.now();
        if (ultimoEnvio != null && ahora.isBefore(ultimoEnvio.plus(ESPERA))) {
            throw new NegocioException("Ya enviamos un enlace hace un momento. Revisa el correo (también en Spam) o intenta en 2 minutos.");
        }
        if (!ahora.toLocalDate().equals(dia)) {
            dia = ahora.toLocalDate();
            enviadosHoy = 0;
        }
        if (enviadosHoy >= MAXIMO_POR_DIA) {
            throw new NegocioException("Se pidieron demasiados enlaces hoy. Intenta de nuevo mañana.");
        }
        ultimoEnvio = ahora;
        enviadosHoy++;

        byte[] bytes = new byte[32];
        azar.nextBytes(bytes);
        String codigo = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        administrador.guardarRecuperacion(huella(codigo), ahora.plus(VIGENCIA));

        Configuracion negocio = configuracion.obtener();
        String nombre = negocio.getNombreNegocio() == null || negocio.getNombreNegocio().isBlank()
                ? "BeautyStock" : negocio.getNombreNegocio();
        // El codigo va despues de # para que no quede en los registros del servidor.
        String enlace = direccionApp + "/clave.html#" + codigo;
        if (!correo.enviar(nombre, destino, "Cambia tu contraseña de " + nombre, plantilla(nombre, enlace))) {
            ultimoEnvio = null; // no salio: se puede reintentar de una vez
            throw new NegocioException("No se pudo enviar el correo. Intenta de nuevo en unos minutos.");
        }
        log.info("Se envió un enlace para restablecer la contraseña.");
    }

    public void restablecer(String codigo, String nueva, String confirmacion) {
        administrador.restablecerClave(codigo == null ? "" : huella(codigo.trim()), nueva, confirmacion);
    }

    static String huella(String codigo) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(codigo.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String plantilla(String nombre, String enlace) {
        String n = nombre.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
        return "<div style=\"font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#26222A;line-height:1.5\">"
                + "<h2 style=\"color:#B04856\">" + n + "</h2>"
                + "<p>Recibimos una solicitud para cambiar la contraseña del panel de administración.</p>"
                + "<p style=\"margin:28px 0\"><a href=\"" + enlace + "\" style=\"background:#B04856;color:#fff;padding:14px 24px;"
                + "border-radius:10px;text-decoration:none;font-weight:bold\">Poner una contraseña nueva</a></p>"
                + "<p>El enlace sirve una sola vez y vence en 30 minutos.</p>"
                + "<p style=\"color:#6B6570;font-size:13px\">Si no fuiste tú, no hagas nada: tu contraseña sigue igual.</p></div>";
    }
}
