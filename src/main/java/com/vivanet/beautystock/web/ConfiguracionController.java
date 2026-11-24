package com.vivanet.beautystock.web;

import java.io.IOException;
import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.vivanet.beautystock.dto.Dtos.CambiarClaveRequest;
import com.vivanet.beautystock.dto.Dtos.ConfiguracionDto;
import com.vivanet.beautystock.dto.Dtos.MarcaDto;
import com.vivanet.beautystock.dto.Dtos.PoliticaDto;
import com.vivanet.beautystock.dto.Dtos.PanelDto;
import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.service.AdministradorService;
import com.vivanet.beautystock.service.ConfiguracionService;
import com.vivanet.beautystock.service.ConsecutivoService;
import com.vivanet.beautystock.service.NegocioException;
import com.vivanet.beautystock.service.PanelService;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
public class ConfiguracionController {

    private final ConfiguracionService servicio;
    private final PanelService panel;
    private final ConsecutivoService consecutivos;
    private final AdministradorService administrador;

    public ConfiguracionController(ConfiguracionService servicio, PanelService panel,
            ConsecutivoService consecutivos, AdministradorService administrador) {
        this.administrador = administrador;
        this.servicio = servicio;
        this.panel = panel;
        this.consecutivos = consecutivos;
    }

    @GetMapping("/api/sesion")
    public Map<String, String> sesion(Principal usuario) {
        return Map.of("usuario", usuario.getName());
    }

    /** Cambia la contrasena del administrador y cierra sus sesiones en otros dispositivos. */
    @PostMapping("/api/sesion/clave")
    public Map<String, Object> cambiarClave(Principal usuario, @RequestBody CambiarClaveRequest datos, HttpSession sesion) {
        int cerradas = administrador.cambiarClave(usuario.getName(), datos.actual(), datos.nueva(), datos.confirmacion(),
                sesion.getId());
        return Map.of("sesionesCerradas", cerradas);
    }

    /** Proximo numero de venta (V) o compra (C), para mostrarlo en el encabezado del formulario. */
    @GetMapping("/api/consecutivos/{prefijo}")
    public Map<String, String> proximo(@PathVariable String prefijo) {
        if (!prefijo.equals("V") && !prefijo.equals("C")) {
            throw new NegocioException("Prefijo no valido.");
        }
        return Map.of("numero", consecutivos.proximo(prefijo));
    }

    @GetMapping("/api/panel")
    public PanelDto panel() {
        return panel.panel();
    }

    @GetMapping("/api/configuracion")
    public ConfiguracionDto consultar() {
        return servicio.consultar();
    }

    @PutMapping("/api/configuracion")
    public ConfiguracionDto guardar(@Valid @RequestBody ConfiguracionDto datos) {
        return servicio.guardar(datos);
    }

    @PostMapping(path = "/api/configuracion/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> logo(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        servicio.guardarLogo(archivo);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/api/configuracion/logo-blanco", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> logoBlanco(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        servicio.guardarLogoBlanco(archivo);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/api/configuracion/icono", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> icono(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        servicio.guardarIcono(archivo);
        return ResponseEntity.noContent().build();
    }

    @GetMapping({ "/api/configuracion/politicas", "/api/public/politicas" })
    public List<PoliticaDto> politicas() {
        return servicio.politicas();
    }

    @PutMapping("/api/configuracion/politicas")
    public List<PoliticaDto> guardarPoliticas(@RequestBody List<PoliticaDto> lista) {
        return servicio.guardarPoliticas(lista);
    }

    /** Nombre, frase, color y logos del negocio (para el inicio de sesion y las paginas de error). */
    @GetMapping("/api/public/marca")
    public MarcaDto marca() {
        return servicio.marca();
    }

    @GetMapping("/api/public/logo")
    public ResponseEntity<byte[]> verLogo() {
        Configuracion c = servicio.obtener();
        if (c.getLogo() == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(c.getLogoContentType())).body(c.getLogo());
    }
}
