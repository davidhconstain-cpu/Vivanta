package com.vivanet.beautystock.service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Envia correos con Resend (por HTTPS: el plan gratis de Render no permite SMTP).
 * Se activa con la variable RESEND_API_KEY. Sin un dominio propio verificado, Resend solo
 * entrega al correo con el que se creo la cuenta: por eso RECUPERACION_CORREO debe ser ese mismo.
 */
@Service
public class CorreoService {

    private static final Logger log = LoggerFactory.getLogger(CorreoService.class);

    private final String apiKey;
    private final String remitente;
    private final URI url;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public CorreoService(@Value("${RESEND_API_KEY:}") String apiKey,
            @Value("${CORREO_REMITENTE:onboarding@resend.dev}") String remitente,
            @Value("${RESEND_URL:https://api.resend.com/emails}") String url) {
        this.apiKey = apiKey.trim();
        this.remitente = remitente.trim();
        this.url = URI.create(url.trim());
    }

    public boolean activo() {
        return !apiKey.isEmpty();
    }

    /** Envia un correo. Devuelve false si Resend no lo acepto (el motivo queda en el registro). */
    public boolean enviar(String nombreRemitente, String para, String asunto, String html) {
        String cuerpo = "{\"from\":" + json(nombreRemitente.replaceAll("[<>\",\\r\\n]", " ").trim() + " <" + remitente + ">")
                + ",\"to\":[" + json(para) + "],\"subject\":" + json(asunto) + ",\"html\":" + json(html) + "}";
        HttpRequest pedido = HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .header("User-Agent", "BeautyStock")
                .POST(HttpRequest.BodyPublishers.ofString(cuerpo, StandardCharsets.UTF_8)).build();
        try {
            HttpResponse<String> r = http.send(pedido, HttpResponse.BodyHandlers.ofString());
            if (r.statusCode() / 100 == 2) {
                return true;
            }
            log.error("Resend no aceptó el correo ({}): {}", r.statusCode(), r.body());
        } catch (IOException e) {
            log.error("No se pudo conectar con Resend: {}", e.toString());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return false;
    }

    private static String json(String texto) {
        StringBuilder s = new StringBuilder("\"");
        for (char c : texto.toCharArray()) {
            if (c == '"' || c == '\\') {
                s.append('\\').append(c);
            } else if (c < 0x20) {
                s.append(String.format("\\u%04x", (int) c));
            } else {
                s.append(c);
            }
        }
        return s.append('"').toString();
    }
}
