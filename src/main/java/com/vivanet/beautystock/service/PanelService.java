package com.vivanet.beautystock.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.dto.Dtos.AlertaDto;
import com.vivanet.beautystock.dto.Dtos.CatalogoDto;
import com.vivanet.beautystock.dto.Dtos.GastoDto;
import com.vivanet.beautystock.dto.Dtos.PanelDto;
import com.vivanet.beautystock.dto.Dtos.ProductoCatalogoDto;
import com.vivanet.beautystock.dto.Dtos.ProductoDelSetDto;
import com.vivanet.beautystock.dto.Dtos.ProductoDto;
import com.vivanet.beautystock.dto.Dtos.VencimientoDto;
import com.vivanet.beautystock.entity.Compra;
import com.vivanet.beautystock.entity.CompraTransito;
import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.entity.EstadoPedido;
import com.vivanet.beautystock.entity.EstadoVenta;
import com.vivanet.beautystock.entity.Venta;
import com.vivanet.beautystock.repository.CompraRepository;
import com.vivanet.beautystock.repository.CompraTransitoRepository;
import com.vivanet.beautystock.repository.PedidoRepository;
import com.vivanet.beautystock.repository.VentaRepository;
import com.vivanet.beautystock.service.InventarioService.Existencias;

/** Resumen del panel principal y datos del catalogo publico. */
@Service
public class PanelService {

    /** Con cuantos dias se avisa que un producto de la tienda esta por vencerse. */
    private static final int DIAS_ANTES_DE_VENCER = 60;

    private final VentaRepository ventas;
    private final CompraRepository compras;
    private final CompraTransitoRepository transitos;
    private final PedidoRepository pedidos;
    private final InventarioService inventario;
    private final ProductoService productos;
    private final ConfiguracionService configuracion;

    private final ContenidoCatalogoService contenido;
    private final GastoService gastos;

    public PanelService(VentaRepository ventas, CompraRepository compras, PedidoRepository pedidos,
            InventarioService inventario, ProductoService productos, ConfiguracionService configuracion,
            ContenidoCatalogoService contenido, GastoService gastos, CompraTransitoRepository transitos) {
        this.transitos = transitos;
        this.contenido = contenido;
        this.gastos = gastos;
        this.ventas = ventas;
        this.compras = compras;
        this.pedidos = pedidos;
        this.inventario = inventario;
        this.productos = productos;
        this.configuracion = configuracion;
    }

    @Transactional
    public PanelDto panel() {
        LocalDate hoy = LocalDate.now();
        List<Venta> deHoy = activas(ventas.entreFechas(hoy.atStartOfDay(), hoy.plusDays(1).atStartOfDay()));
        List<Venta> delMes = activas(ventas.entreFechas(hoy.withDayOfMonth(1).atStartOfDay(),
                hoy.plusDays(1).atStartOfDay()));

        // Los gastos recurrentes que ya toca pagar aparecen como pendientes (y como alerta).
        gastos.generarPendientes();
        List<GastoDto> gastosPendientes = gastos.pendientes();

        List<Venta> porCobrar = ventas.pendientesDeCobro();
        List<Compra> porPagar = compras.pendientesDePago();

        long unidades = 0;
        long valor = 0;
        for (Existencias e : inventario.existenciasDeTodos().values()) {
            unidades += e.fisicas();
            valor += e.valor();
        }

        List<AlertaDto> alertas = new ArrayList<>();
        List<ProductoDto> activos = productos.listar(null, null, true);
        for (ProductoDto p : activos) {
            if (p.combo()) {
                continue; // los sets dependen de sus productos, que ya tienen sus propias alertas
            }
            if (p.existencias() == 0) {
                alertas.add(new AlertaDto("agotado", p.nombre(), "Sin existencias", "Agotado", "inventario"));
            } else if (p.stockBajo()) {
                alertas.add(new AlertaDto("stock", p.nombre(), "Quedan " + p.existencias() + " unidades · mínimo "
                        + p.stockMinimo(), "Stock bajo", "inventario"));
            }
        }
        List<ProductoDto> enOferta = activos.stream().filter(ProductoDto::ofertaActiva).toList();
        if (!enOferta.isEmpty()) {
            long terminan = enOferta.stream()
                    .filter(p -> p.ofertaHasta() != null && !p.ofertaHasta().isAfter(hoy.plusDays(1))).count();
            alertas.add(new AlertaDto("oferta", enOferta.size() + " oferta(s) activa(s) en el catálogo",
                    terminan > 0 ? terminan + " termina(n) hoy o mañana" : "Se muestran con el precio anterior tachado",
                    "Oferta", "inventario"));
        }
        List<String> bajoCosto = activos.stream()
                .filter(p -> !p.combo() && p.costo() > 0 && p.precioActual() <= p.costo())
                .map(ProductoDto::nombre).toList();
        if (!bajoCosto.isEmpty()) {
            alertas.add(new AlertaDto("perdida", bajoCosto.size() == 1 ? "1 producto sin ganancia" : bajoCosto.size() + " productos sin ganancia",
                    "Se vende por lo mismo o menos de lo que costó.",
                    "Revisar", "inventario"));
        }
        for (Venta v : porCobrar) {
            String quien = v.getCliente() != null ? v.getCliente().getNombre() : "Cliente";
            agregarVencimiento(alertas, v.getFechaVencimiento(), hoy,
                    quien + " debe " + Pesos.formato(v.getSaldo()), "Venta " + v.getNumero(), "ventas");
        }
        for (Compra c : porPagar) {
            agregarVencimiento(alertas, c.getFechaVencimiento(), hoy, "Pago a proveedor " + c.getNumero(),
                    "Saldo " + Pesos.formato(c.getSaldo()) + (c.getProveedor() != null ? " · " + c.getProveedor() : ""),
                    "compras");
        }
        for (CompraTransito t : transitos.enOrden()) {
            if (t.getFechaEstimada() != null && !t.getFechaEstimada().isAfter(hoy)) {
                boolean esHoy = t.getFechaEstimada().isEqual(hoy);
                String quien = CompraTransitoService.numero(t.getId())
                        + (t.getProveedor() != null ? " · " + t.getProveedor() : "");
                alertas.add(new AlertaDto("transito", esHoy ? "Hoy llega un pedido" : "Pedido retrasado",
                        quien + (esHoy ? "" : " · debía llegar el " + t.getFechaEstimada()
                                .format(DateTimeFormatter.ofPattern("d 'de' MMMM", Locale.of("es", "CO")))),
                        esHoy ? "Hoy" : "Retrasado", "compras"));
            }
        }
        agregarVencimientosDeProductos(alertas, hoy);
        for (GastoDto g : gastosPendientes) {
            agregarVencimiento(alertas, g.fecha(), hoy, "Gasto: " + g.concepto(),
                    Pesos.formato(g.valor()) + " · márcalo como pagado", "gastos");
        }
        long pendientes = pedidos.countByEstado(EstadoPedido.PENDIENTE);
        long demorados = pedidos.countByEstadoAndFechaHoraBefore(EstadoPedido.PENDIENTE,
                PedidoService.limiteParaConfirmar());
        long nuevos = pendientes - demorados;
        if (nuevos > 0) {
            alertas.add(0, new AlertaDto("pedido", nuevos == 1 ? "1 pedido del catálogo por confirmar"
                    : nuevos + " pedidos del catálogo por confirmar",
                    "Las unidades quedan reservadas hasta que confirmes o canceles", "Nuevo", "pedidos"));
        }
        if (demorados > 0) {
            alertas.add(0, new AlertaDto("pedido-demorado", demorados == 1 ? "1 pedido lleva más de 24 horas sin confirmar"
                    : demorados + " pedidos llevan más de 24 horas sin confirmar",
                    "Sus unidades siguen reservadas: confírmalos o cancélalos", "Demorado", "pedidos"));
        }
        Configuracion config = configuracion.obtener();
        boolean whatsappConfigurado = config.getWhatsapp() != null && !config.getWhatsapp().isBlank();
        if (!whatsappConfigurado) {
            alertas.add(0, new AlertaDto("vencido", "Falta el número de WhatsApp",
                    "El catálogo no puede recibir pedidos. Configúralo aquí.", "Pendiente", "configuracion"));
        }
        long clientesConSaldo = porCobrar.stream().filter(v -> v.getCliente() != null)
                .map(v -> v.getCliente().getId()).distinct().count();

        return new PanelDto(
                deHoy.stream().mapToLong(Venta::getTotal).sum(),
                deHoy.stream().mapToLong(Venta::getUtilidad).sum(),
                deHoy.size(),
                delMes.stream().mapToLong(Venta::getTotal).sum(),
                delMes.stream().mapToLong(Venta::getUtilidad).sum(),
                porCobrar.stream().mapToLong(Venta::getSaldo).sum(),
                porPagar.stream().mapToLong(Compra::getSaldo).sum(),
                unidades, valor, pendientes, alertas, whatsappConfigurado, activos.size(),
                config.getMetaVentasMes(), config.getMetaUtilidadMes(), clientesConSaldo);
    }

    /** Productos para el catalogo publico (solo activos; agotados segun la configuracion). */
    @Transactional
    public CatalogoDto catalogo() {
        Configuracion config = configuracion.obtener();
        if (!config.isCatalogoHabilitado()) {
            return new CatalogoDto(false, configuracion.negocioPublico(), List.of(), List.of(), List.of());
        }
        // Lo de Perla se vende solo en Perla. Si ese catalogo esta apagado, vuelve a mostrarse aqui.
        List<ProductoCatalogoDto> lista = productosPublicos(config, p -> !(p.enPerla() && config.isPerlaHabilitado()));
        return new CatalogoDto(true, configuracion.negocioPublico(), lista, contenido.promocionesPublicas(),
                contenido.categoriasDestacadas(lista));
    }

    /** Productos del catalogo de bisuteria Perla. Comparte pedidos, inventario y datos del negocio con el principal. */
    @Transactional
    public CatalogoDto catalogoPerla() {
        Configuracion config = configuracion.obtener();
        boolean abierto = config.isCatalogoHabilitado() && config.isPerlaHabilitado();
        return new CatalogoDto(abierto, configuracion.negocioPublico(),
                abierto ? productosPublicos(config, ProductoDto::enPerla) : List.of(), List.of(), List.of());
    }

    private List<ProductoCatalogoDto> productosPublicos(Configuracion config, Predicate<ProductoDto> cuales) {
        Map<Long, List<Long>> imagenes = productos.imagenesPorProducto();
        return productos.listar(null, null, true).stream()
                .filter(cuales)
                .filter(p -> config.isMostrarAgotados() || p.disponible() > 0)
                .map(p -> new ProductoCatalogoDto(p.id(), p.nombre(), p.marca(), p.categoriaNombre(),
                        p.descripcion(), p.precioActual(), (int) p.disponible(),
                        imagenes.getOrDefault(p.id(), List.of()),
                        p.ofertaActiva() ? p.precioVenta() : 0, p.ofertaActiva() ? p.ofertaHasta() : null,
                        p.combo(), p.componentes().stream()
                                .map(c -> (c.cantidad() > 1 ? c.cantidad() + " × " : "") + c.nombre())
                                .collect(java.util.stream.Collectors.joining(", ")),
                        p.precioSeparado(),
                        p.componentes().stream()
                                .map(c -> new ProductoDelSetDto(c.nombre(), c.cantidad(), c.precioActual(),
                                        imagenes.getOrDefault(c.productoId(), List.of()).stream().findFirst().orElse(null)))
                                .toList()))
                .toList();
    }

    /** Productos de la tienda vencidos o por vencerse: una alerta para cada grupo. */
    private void agregarVencimientosDeProductos(List<AlertaDto> alertas, LocalDate hoy) {
        List<VencimientoDto> lotes = inventario.vencimientos();
        List<String> vencidos = lotes.stream().filter(l -> l.vence().isBefore(hoy))
                .map(VencimientoDto::productoNombre).distinct().toList();
        List<String> pronto = lotes.stream()
                .filter(l -> !l.vence().isBefore(hoy) && !l.vence().isAfter(hoy.plusDays(DIAS_ANTES_DE_VENCER)))
                .map(VencimientoDto::productoNombre).distinct().toList();
        if (!vencidos.isEmpty()) {
            alertas.add(new AlertaDto("lote-vencido", vencidos.size() == 1 ? "1 producto vencido"
                    : vencidos.size() + " productos vencidos", primeros(vencidos), "Vencido", "inventario"));
        }
        if (!pronto.isEmpty()) {
            alertas.add(new AlertaDto("lote-por-vencer", pronto.size() == 1 ? "1 producto se vence pronto"
                    : pronto.size() + " productos se vencen pronto", primeros(pronto), "Por vencer", "inventario"));
        }
    }

    private static String primeros(List<String> nombres) {
        return String.join(", ", nombres.subList(0, Math.min(3, nombres.size()))) + (nombres.size() > 3 ? "…" : "");
    }

    /** Aviso tres dias antes del vencimiento y cuando ya esta vencido. */
    private static void agregarVencimiento(List<AlertaDto> alertas, LocalDate vence, LocalDate hoy, String titulo,
            String detalle, String vista) {
        if (vence == null) {
            return;
        }
        String fecha = vence.format(DateTimeFormatter.ofPattern("d 'de' MMMM", Locale.of("es", "CO")));
        if (vence.isBefore(hoy)) {
            alertas.add(new AlertaDto("vencido", titulo, detalle + " · venció el " + fecha, "Vencido", vista));
        } else if (!vence.isAfter(hoy.plusDays(3))) {
            long dias = ChronoUnit.DAYS.between(hoy, vence);
            String cuando = dias == 0 ? "Hoy" : dias == 1 ? "Mañana" : "En " + dias + " días";
            alertas.add(new AlertaDto("por-vencer", titulo, detalle + " · vence el " + fecha, cuando, vista));
        }
    }

    private static List<Venta> activas(List<Venta> lista) {
        return lista.stream().filter(v -> v.getEstado() == EstadoVenta.ACTIVA).toList();
    }
}
