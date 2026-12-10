package com.vivanet.beautystock.web;

import java.io.IOException;
import java.util.List;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.vivanet.beautystock.dto.Dtos.AnularRequest;
import com.vivanet.beautystock.dto.Dtos.ArchivoCompraDto;
import com.vivanet.beautystock.dto.Dtos.CompraDto;
import com.vivanet.beautystock.dto.Dtos.CompraRequest;
import com.vivanet.beautystock.dto.Dtos.PagoRequest;
import com.vivanet.beautystock.service.CompraArchivoService;
import com.vivanet.beautystock.service.CompraService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/compras")
public class CompraController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final CompraService servicio;
    private final CompraArchivoService archivos;

    public CompraController(CompraService servicio, CompraArchivoService archivos) {
        this.servicio = servicio;
        this.archivos = archivos;
    }

    @GetMapping
    public List<CompraDto> listar(@RequestParam(defaultValue = "false") boolean pendientes) {
        return servicio.listar(pendientes);
    }

    /** Plantilla de Excel vacia para llenar la compra (codigo, cantidad, costo y descripcion). */
    @GetMapping("/plantilla")
    public ResponseEntity<byte[]> plantilla() {
        return descarga(archivos.plantilla(), "plantilla-compra.xlsx");
    }

    /** Codigos y nombres de los productos registrados, para cruzar al llenar la plantilla. */
    @GetMapping("/productos-excel")
    public ResponseEntity<byte[]> productosExcel() {
        return descarga(archivos.listaProductos(), "lista-de-productos.xlsx");
    }

    /** Lee el archivo lleno y devuelve las lineas para el formulario. No registra la compra. */
    @PostMapping("/leer-archivo")
    public ArchivoCompraDto leerArchivo(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        return archivos.leer(archivo);
    }

    @GetMapping("/{id}")
    public CompraDto consultar(@PathVariable Long id) {
        return servicio.consultar(id);
    }

    @PostMapping
    public CompraDto registrar(@Valid @RequestBody CompraRequest datos) {
        return servicio.registrar(datos);
    }

    @PostMapping("/{id}/anular")
    public CompraDto anular(@PathVariable Long id, @Valid @RequestBody AnularRequest datos) {
        return servicio.anular(id, datos.motivo());
    }

    @PostMapping("/{id}/pagos")
    public CompraDto abonar(@PathVariable Long id, @Valid @RequestBody PagoRequest pago) {
        return servicio.abonar(id, pago);
    }

    private static ResponseEntity<byte[]> descarga(byte[] contenido, String nombre) {
        return ResponseEntity.ok().contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .body(contenido);
    }
}
