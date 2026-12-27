package com.vivanet.beautystock.web;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.web.util.HtmlUtils;

import com.vivanet.beautystock.dto.Dtos.CatalogoDto;
import com.vivanet.beautystock.service.PanelService;
import com.vivanet.beautystock.service.PerlaService;

/** Catalogo de bisuteria Perla: su pagina, sus productos y el interruptor del administrador. */
@RestController
public class PerlaController {

    private final PerlaService perla;
    private final PanelService panel;
    /** La pagina tal como esta en static/perla/index.html (se lee una vez). */
    private final String plantilla;

    public PerlaController(PerlaService perla, PanelService panel) throws IOException {
        this.perla = perla;
        this.panel = panel;
        try (InputStream entrada = new ClassPathResource("static/perla/index.html").getInputStream()) {
            this.plantilla = new String(entrada.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    /** La foto de la vista previa de WhatsApp necesita la direccion completa del sitio: se escribe aqui. */
    @GetMapping({ "/perla/", "/perla/index.html" })
    public ResponseEntity<String> pagina() {
        String sitio = ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
        return ResponseEntity.ok().contentType(new MediaType("text", "html", StandardCharsets.UTF_8))
                .body(plantilla.replace("{{sitio}}", HtmlUtils.htmlEscape(sitio)));
    }

    @GetMapping("/api/public/perla")
    public CatalogoDto productos() {
        return panel.catalogoPerla();
    }

    @GetMapping("/api/perla")
    public Map<String, Boolean> consultar() {
        return Map.of("habilitado", perla.habilitado());
    }

    @PutMapping("/api/perla")
    public Map<String, Boolean> habilitar(@RequestBody Map<String, Boolean> datos) {
        return Map.of("habilitado", perla.habilitar(Boolean.TRUE.equals(datos.get("habilitado"))));
    }
}
