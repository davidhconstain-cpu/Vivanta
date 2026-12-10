package com.vivanet.beautystock.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.dto.Dtos.TransitoDto;
import com.vivanet.beautystock.dto.Dtos.TransitoItemDto;
import com.vivanet.beautystock.dto.Dtos.TransitoItemRequest;
import com.vivanet.beautystock.dto.Dtos.TransitoRequest;
import com.vivanet.beautystock.entity.CompraTransito;
import com.vivanet.beautystock.entity.CompraTransitoItem;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.repository.CompraTransitoRepository;

/**
 * Pedidos en transito: se guardan para recibirlos despues. No mueven inventario ni dinero.
 * Recibirlos es registrar la compra normal con su transitoId (ver CompraService.registrar).
 */
@Service
public class CompraTransitoService {

    private final CompraTransitoRepository transitos;
    private final ProductoService productos;

    public CompraTransitoService(CompraTransitoRepository transitos, ProductoService productos) {
        this.transitos = transitos;
        this.productos = productos;
    }

    @Transactional(readOnly = true)
    public List<TransitoDto> listar() {
        return transitos.enOrden().stream().map(CompraTransitoService::aDto).toList();
    }

    @Transactional
    public TransitoDto crear(TransitoRequest datos) {
        CompraTransito t = new CompraTransito();
        llenar(t, datos);
        return aDto(transitos.save(t));
    }

    @Transactional
    public TransitoDto actualizar(Long id, TransitoRequest datos) {
        CompraTransito t = buscar(id);
        t.getItems().clear();
        transitos.flush();
        llenar(t, datos);
        t.setActualizadaEn(LocalDateTime.now());
        return aDto(t);
    }

    @Transactional
    public void eliminar(Long id) {
        transitos.borrarItems(id);
        if (transitos.borrar(id) == 0) {
            throw new NegocioException("Ese pedido en tránsito ya no existe (quizá ya se recibió).");
        }
    }

    private void llenar(CompraTransito t, TransitoRequest datos) {
        t.setFechaPedido(datos.fechaPedido() != null ? datos.fechaPedido() : LocalDate.now());
        t.setFechaEstimada(datos.fechaEstimada());
        t.setProveedor(texto(datos.proveedor()));
        t.setNota(texto(datos.nota()));
        for (TransitoItemRequest i : datos.items()) {
            Producto p = productos.buscar(i.productoId());
            if (p.isCombo()) {
                throw new NegocioException(p.getNombre() + " es un set: pide los productos que incluye.");
            }
            t.getItems().add(new CompraTransitoItem(t, p, i.cantidad(), i.costoUnitario(), texto(i.descripcion())));
        }
    }

    private CompraTransito buscar(Long id) {
        return transitos.findById(id)
                .orElseThrow(() -> new NegocioException("Ese pedido en tránsito ya no existe (quizá ya se recibió)."));
    }

    static String numero(Long id) {
        return String.format("T-%04d", id);
    }

    private static TransitoDto aDto(CompraTransito t) {
        List<TransitoItemDto> items = t.getItems().stream().map(i -> new TransitoItemDto(
                i.getProducto().getId(), i.getProducto().getCodigo(), i.getProducto().getNombre(),
                i.getProducto().isActivo(), i.getCantidad(), i.getCostoUnitario(), i.getSubtotal(),
                i.getDescripcion())).toList();
        int unidades = items.stream().mapToInt(TransitoItemDto::cantidad).sum();
        long total = items.stream().mapToLong(TransitoItemDto::subtotal).sum();
        return new TransitoDto(t.getId(), numero(t.getId()), t.getFechaPedido(), t.getFechaEstimada(),
                t.getProveedor(), t.getNota(), unidades, total, t.getCreadaEn(), items);
    }

    private static String texto(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
