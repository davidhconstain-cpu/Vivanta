package com.vivanet.beautystock.web;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.vivanet.beautystock.service.RecuperacionClaveService;

/** Recuperar la contrasena sin haber iniciado sesion (por eso va en /api/public). */
@RestController
@RequestMapping("/api/public/clave")
public class RecuperacionClaveController {

    public record RestablecerRequest(String codigo, String nueva, String confirmacion) {
    }

    private final RecuperacionClaveService servicio;

    public RecuperacionClaveController(RecuperacionClaveService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public Map<String, Boolean> disponible() {
        return Map.of("disponible", servicio.disponible());
    }

    @PostMapping("/enlace")
    public Map<String, String> pedirEnlace() {
        servicio.enviarEnlace();
        return Map.of("destino", servicio.destinoOculto());
    }

    @PostMapping("/restablecer")
    public Map<String, Boolean> restablecer(@RequestBody RestablecerRequest datos) {
        servicio.restablecer(datos.codigo(), datos.nueva(), datos.confirmacion());
        return Map.of("ok", true);
    }
}
