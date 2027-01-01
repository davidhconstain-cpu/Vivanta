package com.vivanet.beautystock.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.dto.Dtos.CompraItemRequest;
import com.vivanet.beautystock.dto.Dtos.CompraRequest;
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

    /**
     * Descuenta del pedido lo que llego en la compra indicada. Lo que falto sigue en camino si asi
     * se pidio; si no, o si llego todo, el pedido se borra. Va en la misma transaccion de la compra:
     * si la compra falla, el pedido queda como estaba.
     */
    @Transactional
    public void recibir(CompraRequest compra, String numeroCompra) {
        CompraTransito t = transitos.paraRecibir(compra.transitoId()).orElseThrow(() -> new NegocioException(
                "Ese pedido en camino ya fue recibido o eliminado. Revisa las compras recibidas."));
        // Si alguien lo cambio o recibio una parte despues de abrirlo, no se registra: se duplicaria mercancia.
        if (compra.transitoVersion() != null && !micros(compra.transitoVersion()).equals(micros(t.getActualizadaEn()))) {
            throw new NegocioException("El pedido " + numero(t.getId())
                    + " cambió mientras lo recibías. Ábrelo de nuevo en Compras, En camino.");
        }
        Map<Long, Integer> llegaron = new HashMap<>();
        for (CompraItemRequest i : compra.items()) {
            llegaron.merge(i.productoId(), i.cantidad(), Integer::sum);
        }
        for (Iterator<CompraTransitoItem> it = t.getItems().iterator(); it.hasNext();) {
            CompraTransitoItem item = it.next();
            int llego = Math.min(item.getCantidad(), llegaron.getOrDefault(item.getProducto().getId(), 0));
            llegaron.merge(item.getProducto().getId(), -llego, Integer::sum);
            if (llego == item.getCantidad()) {
                it.remove();
            } else {
                item.setCantidad(item.getCantidad() - llego);
            }
        }
        if (t.getItems().isEmpty() || !Boolean.TRUE.equals(compra.faltantesSiguen())) {
            transitos.delete(t);
            return;
        }
        t.setFechaEstimada(compra.faltantesLlegan());
        String nota = "Llegó una parte en " + numeroCompra + (t.getNota() != null ? " · " + t.getNota() : "");
        t.setNota(nota.length() > 500 ? nota.substring(0, 500) : nota);
        t.setActualizadaEn(LocalDateTime.now());
    }

    /** La base de datos guarda la hora hasta los microsegundos. */
    private static LocalDateTime micros(LocalDateTime hora) {
        return hora.truncatedTo(ChronoUnit.MICROS);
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
                t.getProveedor(), t.getNota(), unidades, total, t.getCreadaEn(), t.getActualizadaEn(), items);
    }

    private static String texto(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
