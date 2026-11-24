package com.vivanet.beautystock.web;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.vivanet.beautystock.dto.Dtos.MarcaDto;
import com.vivanet.beautystock.service.ConfiguracionService;

/**
 * Entrega la pagina del catalogo con el nombre y el icono del negocio ya escritos.
 * Asi, cuando se comparte el enlace por WhatsApp o Facebook (que no ejecutan JavaScript),
 * la vista previa dice "Catálogo · <nombre del negocio>" y no solo "Catálogo".
 */
@RestController
public class CatalogoPaginaController {

    private final ConfiguracionService configuracion;
    /** La pagina tal como esta en static/catalogo/index.html (se lee una vez). */
    private final String plantilla;

    public CatalogoPaginaController(ConfiguracionService configuracion) throws IOException {
        this.configuracion = configuracion;
        try (InputStream entrada = new ClassPathResource("static/catalogo/index.html").getInputStream()) {
            this.plantilla = new String(entrada.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    @GetMapping({ "/catalogo/", "/catalogo/index.html" })
    public ResponseEntity<String> pagina() {
        MarcaDto m = configuracion.marca();
        String nombre = html(m.nombreNegocio());
        String html = plantilla
                .replace("<title>Catálogo</title>", "<title>Catálogo · " + nombre + "</title>")
                .replace("content=\"Catálogo de productos. Haz tu pedido por WhatsApp.\"",
                        "content=\"Catálogo de " + nombre + ". Haz tu pedido por WhatsApp.\"");
        if (m.iconoUrl() != null && !m.iconoUrl().isBlank()) {
            html = html.replace("<link rel=\"icon\" href=\"data:,\">", "<link rel=\"icon\" href=\"" + html(m.iconoUrl()) + "\">");
        }
        if (m.colorPrincipal() != null) {
            html = html.replace("<meta name=\"theme-color\" content=\"#C65360\">",
                    "<meta name=\"theme-color\" content=\"" + html(m.colorPrincipal()) + "\">");
        }
        return ResponseEntity.ok().contentType(new MediaType("text", "html", StandardCharsets.UTF_8)).body(html);
    }

    /** Escapa un texto para ponerlo dentro del HTML o de un atributo entre comillas. */
    private static String html(String texto) {
        return texto == null ? "" : texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
