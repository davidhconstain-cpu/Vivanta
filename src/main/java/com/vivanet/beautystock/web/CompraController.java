package com.vivanet.beautystock.web;

import java.io.IOException;
import java.util.List;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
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
import com.vivanet.beautystock.dto.Dtos.TransitoDto;
import com.vivanet.beautystock.dto.Dtos.TransitoRequest;
import com.vivanet.beautystock.service.CompraArchivoService;
import com.vivanet.beautystock.service.CompraService;
import com.vivanet.beautystock.service.CompraTransitoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/compras")
public class CompraController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final CompraService servicio;
    private final CompraArchivoService archivos;
    private final CompraTransitoService transitos;

    public CompraController(CompraService servicio, CompraArchivoService archivos, CompraTransitoService transitos) {
        this.servicio = servicio;
        this.archivos = archivos;
        this.transitos = transitos;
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

    /** Pedidos en transito (aun no llegan): no mueven inventario ni dinero. */
    @GetMapping("/transito")
    public List<TransitoDto> transitos() {
        return transitos.listar();
    }

    @PostMapping("/transito")
    public TransitoDto crearTransito(@Valid @RequestBody TransitoRequest datos) {
        return transitos.crear(datos);
    }

    @PutMapping("/transito/{id}")
    public TransitoDto actualizarTransito(@PathVariable Long id, @Valid @RequestBody TransitoRequest datos) {
        return transitos.actualizar(id, datos);
    }

    @DeleteMapping("/transito/{id}")
    public ResponseEntity<Void> eliminarTransito(@PathVariable Long id) {
        transitos.eliminar(id);
        return ResponseEntity.noContent().build();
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
