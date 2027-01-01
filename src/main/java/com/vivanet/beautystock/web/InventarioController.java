package com.vivanet.beautystock.web;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.vivanet.beautystock.dto.Dtos.AjusteRequest;
import com.vivanet.beautystock.dto.Dtos.ConteoDto;
import com.vivanet.beautystock.dto.Dtos.ConteoRequest;
import com.vivanet.beautystock.dto.Dtos.VencimientoDto;
import com.vivanet.beautystock.dto.Dtos.VencimientoRequest;
import com.vivanet.beautystock.dto.Dtos.KardexDto;
import com.vivanet.beautystock.dto.Dtos.LoteDto;
import com.vivanet.beautystock.dto.Dtos.MovimientoDto;
import com.vivanet.beautystock.service.InventarioService;
import com.vivanet.beautystock.service.KardexService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/inventario")
public class InventarioController {

    private final InventarioService servicio;
    private final KardexService kardex;

    public InventarioController(InventarioService servicio, KardexService kardex) {
        this.servicio = servicio;
        this.kardex = kardex;
    }

    @GetMapping("/{productoId}/lotes")
    public List<LoteDto> lotes(@PathVariable Long productoId) {
        return servicio.lotesDe(productoId);
    }

    @GetMapping("/movimientos")
    public List<MovimientoDto> movimientos(@RequestParam(required = false) Long productoId) {
        return servicio.movimientos(productoId);
    }

    /** Trazabilidad de un producto: entradas, salidas y saldo despues de cada movimiento. */
    @GetMapping("/{productoId}/kardex")
    public KardexDto kardex(@PathVariable Long productoId,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate hasta) {
        return kardex.kardex(productoId, desde, hasta);
    }

    @GetMapping("/{productoId}/kardex/excel")
    public ResponseEntity<byte[]> kardexExcel(@PathVariable Long productoId,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate hasta) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("trazabilidad-producto-" + productoId + ".xlsx").build().toString())
                .body(kardex.excel(productoId, desde, hasta));
    }

    @PostMapping("/ajustes")
    public ResponseEntity<Void> ajustar(@Valid @RequestBody AjusteRequest ajuste) {
        servicio.ajustar(ajuste);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/conteo")
    public ConteoDto contar(@Valid @RequestBody ConteoRequest conteo) {
        return servicio.contar(conteo);
    }

    @GetMapping("/vencimientos")
    public List<VencimientoDto> vencimientos() {
        return servicio.vencimientos();
    }

    @PutMapping("/lotes/{loteId}/vencimiento")
    public ResponseEntity<Void> cambiarVencimiento(@PathVariable Long loteId, @RequestBody VencimientoRequest datos) {
        servicio.cambiarVencimiento(loteId, datos.vence());
        return ResponseEntity.noContent().build();
    }
}
