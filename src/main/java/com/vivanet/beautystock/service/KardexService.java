package com.vivanet.beautystock.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.dto.Dtos.KardexDto;
import com.vivanet.beautystock.dto.Dtos.KardexFilaDto;
import com.vivanet.beautystock.entity.Compra;
import com.vivanet.beautystock.entity.CompraItem;
import com.vivanet.beautystock.entity.MovimientoInventario;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.entity.TipoMovimiento;
import com.vivanet.beautystock.entity.Venta;
import com.vivanet.beautystock.entity.VentaItem;
import com.vivanet.beautystock.repository.CompraRepository;
import com.vivanet.beautystock.repository.LoteRepository;
import com.vivanet.beautystock.repository.MovimientoInventarioRepository;
import com.vivanet.beautystock.repository.VentaRepository;

/**
 * Trazabilidad (kardex) de un producto: cada entrada y salida en orden, con el documento
 * que la origino, con quien fue y el saldo de unidades que quedo despues de cada movimiento.
 *
 * Todo cambio de existencias pasa por InventarioService y deja un movimiento, asi que sumar
 * los movimientos desde el principio da las existencias actuales.
 */
@Service
public class KardexService {

    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final MovimientoInventarioRepository movimientos;
    private final CompraRepository compras;
    private final VentaRepository ventas;
    private final ProductoService productos;
    private final LoteRepository lotes;

    public KardexService(MovimientoInventarioRepository movimientos, CompraRepository compras,
            VentaRepository ventas, ProductoService productos, LoteRepository lotes) {
        this.movimientos = movimientos;
        this.compras = compras;
        this.ventas = ventas;
        this.productos = productos;
        this.lotes = lotes;
    }

    /** desde y hasta son opcionales (ambos incluidos); sin ellos se muestra toda la historia. */
    @Transactional(readOnly = true)
    public KardexDto kardex(Long productoId, LocalDate desde, LocalDate hasta) {
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw new NegocioException("La fecha inicial no puede ser posterior a la final.");
        }
        Producto p = productos.buscar(productoId);
        List<MovimientoInventario> todos = movimientos.findByProductoIdOrderByFechaAscIdAsc(productoId);

        // Documentos de origen (compras y ventas) para mostrar proveedor/cliente y valor unitario.
        Set<String> referencias = todos.stream().map(MovimientoInventario::getReferencia)
                .filter(r -> r != null && !r.isBlank()).collect(Collectors.toSet());
        Map<String, Compra> comprasPorNumero = new HashMap<>();
        Map<String, Venta> ventasPorNumero = new HashMap<>();
        if (!referencias.isEmpty()) {
            compras.findByNumeroIn(referencias).forEach(c -> comprasPorNumero.put(c.getNumero(), c));
            ventas.findByNumeroIn(referencias).forEach(v -> ventasPorNumero.put(v.getNumero(), v));
        }

        long saldo = 0;
        long saldoInicial = 0;
        long entradas = 0;
        long salidas = 0;
        List<KardexFilaDto> filas = new ArrayList<>();
        for (MovimientoInventario m : todos) {
            LocalDate dia = m.getFecha().toLocalDate();
            if (hasta != null && dia.isAfter(hasta)) {
                break;
            }
            saldo += m.getCantidad();
            if (desde != null && dia.isBefore(desde)) {
                saldoInicial = saldo;
                continue;
            }
            int entrada = Math.max(m.getCantidad(), 0);
            int salida = Math.max(-m.getCantidad(), 0);
            entradas += entrada;
            salidas += salida;

            String documento = null;
            Long documentoId = null;
            String tercero = null;
            Long valor = null;
            Compra c = comprasPorNumero.get(m.getReferencia());
            Venta v = ventasPorNumero.get(m.getReferencia());
            if (c != null) {
                documento = "COMPRA";
                documentoId = c.getId();
                tercero = c.getProveedor();
                valor = c.getItems().stream().filter(i -> i.getProducto().getId().equals(productoId))
                        .map(CompraItem::getCostoUnitario).findFirst().orElse(null);
            } else if (v != null) {
                documento = "VENTA";
                documentoId = v.getId();
                tercero = v.getCliente() != null ? v.getCliente().getNombre() : null;
                valor = v.getItems().stream().filter(i -> i.getProducto().getId().equals(productoId))
                        .map(VentaItem::getPrecioUnitario).findFirst().orElse(null);
            }
            filas.add(new KardexFilaDto(m.getFecha(), m.getTipo(), m.getReferencia(), documento, documentoId,
                    tercero, valor, m.getMotivo(), entrada, salida, saldo));
        }
        // saldo = unidades al terminar el periodo (todo lo anterior a "hasta", o todo si no hay "hasta").
        return new KardexDto(p.getId(), p.getCodigo(), p.getNombre(), desde, hasta, saldoInicial, entradas,
                salidas, saldo, lotes.existencias(p.getId()), filas);
    }

    /** La misma trazabilidad en Excel. No incluye nombres de clientes (solo el numero de la venta). */
    @Transactional(readOnly = true)
    public byte[] excel(Long productoId, LocalDate desde, LocalDate hasta) {
        KardexDto k = kardex(productoId, desde, hasta);
        List<Object[]> filas = new ArrayList<>();
        filas.add(new Object[] { Excel.negrita("Trazabilidad de " + k.codigo() + " · " + k.nombre()) });
        filas.add(new Object[] { "Periodo: " + (desde == null ? "desde el inicio" : desde) + " a "
                + (hasta == null ? "hoy" : hasta) });
        filas.add(new Object[] { "" });
        filas.add(new Object[] { Excel.negrita("Saldo inicial"), k.saldoInicial() });
        filas.add(new Object[] { Excel.negrita("Entradas"), k.entradas() });
        filas.add(new Object[] { Excel.negrita("Salidas"), k.salidas() });
        filas.add(new Object[] { Excel.negrita("Saldo final"), k.saldoFinal() });
        filas.add(new Object[] { "" });
        filas.add(new Object[] { Excel.negrita("Fecha"), Excel.negrita("Movimiento"), Excel.negrita("Documento"),
                Excel.negrita("Proveedor"), Excel.negrita("Valor unitario"), Excel.negrita("Entrada"),
                Excel.negrita("Salida"), Excel.negrita("Saldo"), Excel.negrita("Motivo") });
        for (KardexFilaDto f : k.filas()) {
            filas.add(new Object[] { f.fecha().format(FECHA_HORA), nombreTipo(f.tipo()), texto(f.referencia()),
                    "COMPRA".equals(f.documento()) ? texto(f.tercero()) : "", f.valorUnitario(),
                    f.entrada() > 0 ? (Object) f.entrada() : null, f.salida() > 0 ? (Object) f.salida() : null,
                    f.saldo(), texto(f.motivo()) });
        }
        return new Excel().hoja("Trazabilidad", filas).bytes();
    }

    static String nombreTipo(TipoMovimiento tipo) {
        return switch (tipo) {
            case COMPRA -> "Compra";
            case VENTA -> "Venta";
            case AJUSTE_ENTRADA -> "Ajuste +";
            case AJUSTE_SALIDA -> "Ajuste −";
            case ANULACION_VENTA -> "Anulación de venta";
            case ANULACION_COMPRA -> "Anulación de compra";
        };
    }

    private static String texto(String valor) {
        return valor == null ? "" : valor;
    }
}
