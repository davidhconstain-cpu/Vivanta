package com.vivanet.beautystock.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.dto.Dtos.PagoRequest;
import com.vivanet.beautystock.dto.Dtos.PedidoCreadoDto;
import com.vivanet.beautystock.dto.Dtos.PedidoDto;
import com.vivanet.beautystock.dto.Dtos.PedidoItemDto;
import com.vivanet.beautystock.dto.Dtos.PedidoItemRequest;
import com.vivanet.beautystock.dto.Dtos.PedidoRequest;
import com.vivanet.beautystock.dto.Dtos.VentaItemRequest;
import com.vivanet.beautystock.dto.Dtos.VentaRequest;
import com.vivanet.beautystock.entity.Cliente;
import com.vivanet.beautystock.entity.ComboItem;
import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.entity.EstadoPedido;
import com.vivanet.beautystock.entity.EstadoVenta;
import com.vivanet.beautystock.entity.FormaPagoPedido;
import com.vivanet.beautystock.entity.Pedido;
import com.vivanet.beautystock.entity.PedidoItem;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.entity.TipoEntrega;
import com.vivanet.beautystock.entity.Venta;
import com.vivanet.beautystock.repository.ComboItemRepository;
import com.vivanet.beautystock.repository.PedidoRepository;

/**
 * Pedidos del catalogo publico. Un pedido PENDIENTE reserva unidades;
 * al CONFIRMARLO se crea la venta y al CANCELARLO se liberan.
 */
@Service
public class PedidoService {

    /** Despues de estas horas sin confirmar, el pedido se avisa en el Inicio. */
    static final int HORAS_PARA_CONFIRMAR = 24;

    private final PedidoRepository pedidos;
    private final ProductoService productos;
    private final InventarioService inventario;
    private final VentaService ventas;
    private final ClienteService clientes;
    private final ConsecutivoService consecutivos;
    private final ConfiguracionService configuracion;
    private final ComboItemRepository combos;

    public PedidoService(PedidoRepository pedidos, ProductoService productos, InventarioService inventario,
            VentaService ventas, ClienteService clientes, ConsecutivoService consecutivos,
            ConfiguracionService configuracion, ComboItemRepository combos) {
        this.combos = combos;
        this.pedidos = pedidos;
        this.productos = productos;
        this.inventario = inventario;
        this.ventas = ventas;
        this.clientes = clientes;
        this.consecutivos = consecutivos;
        this.configuracion = configuracion;
    }

    /** Pedido enviado por un cliente desde el catalogo. */
    @Transactional
    public PedidoCreadoDto crear(PedidoRequest datos) {
        Configuracion config = configuracion.obtener();
        if (!config.isCatalogoHabilitado()) {
            throw new NegocioException("El catalogo esta en mantenimiento.");
        }
        if (config.getWhatsapp() == null || config.getWhatsapp().isBlank()) {
            throw new NegocioException("Por ahora no podemos recibir pedidos en línea. Intenta más tarde.");
        }
        if (datos.tipoEntrega() == TipoEntrega.DOMICILIO
                && (datos.direccion() == null || datos.direccion().isBlank())) {
            throw new NegocioException("La direccion es obligatoria para entrega a domicilio.");
        }

        Pedido pedido = new Pedido();
        pedido.setNumero(consecutivos.siguiente("PED"));
        pedido.setNombreCliente(datos.nombre().trim());
        pedido.setTelefono(datos.telefono().trim());
        pedido.setTipoEntrega(datos.tipoEntrega());
        pedido.setFormaPago(datos.formaPago() != null ? datos.formaPago() : FormaPagoPedido.CONTRA_ENTREGA);
        pedido.setDireccion(CompraService.textoOpcional(datos.direccion()));
        pedido.setObservaciones(CompraService.textoOpcional(datos.observaciones()));

        // Junta cantidades si el mismo producto viene repetido.
        Map<Long, Integer> cantidades = new HashMap<>();
        for (PedidoItemRequest item : datos.items()) {
            cantidades.merge(item.productoId(), item.cantidad(), Integer::sum);
        }
        long subtotal = 0;
        // Unidades que necesita el pedido de cada producto: las sueltas mas las que van dentro de sets.
        Map<Producto, Integer> necesarias = new LinkedHashMap<>();
        Map<Producto, String> dentroDe = new HashMap<>();
        for (Map.Entry<Long, Integer> entrada : cantidades.entrySet()) {
            Producto producto = productos.buscar(entrada.getKey());
            if (!producto.isActivo()) {
                throw new NegocioException(producto.getNombre() + " ya no esta disponible.");
            }
            if (producto.isCombo()) {
                for (ComboItem c : combos.deCombo(producto.getId())) {
                    necesarias.merge(c.getProducto(), entrada.getValue() * c.getCantidad(), Integer::sum);
                    dentroDe.putIfAbsent(c.getProducto(), producto.getNombre());
                }
            } else {
                necesarias.merge(producto, entrada.getValue(), Integer::sum);
            }
            PedidoItem item = new PedidoItem(pedido, producto, entrada.getValue());
            pedido.getItems().add(item);
            subtotal += item.getTotal();
        }
        for (Map.Entry<Producto, Integer> n : necesarias.entrySet()) {
            long disponibles = inventario.disponibles(n.getKey().getId());
            if (n.getValue() > disponibles) {
                String set = dentroDe.get(n.getKey());
                throw new NegocioException(set != null
                        ? "No alcanzan las unidades para " + set + ": de " + n.getKey().getNombre()
                                + " solo quedan " + disponibles + "."
                        : "Solo quedan " + disponibles + " unidades de " + n.getKey().getNombre() + ".");
            }
        }
        long domicilio = datos.tipoEntrega() == TipoEntrega.DOMICILIO ? config.domicilioPara(subtotal) : 0;
        pedido.setSubtotal(subtotal);
        pedido.setCostoDomicilio(domicilio);
        pedido.setTotal(subtotal + domicilio);
        pedidos.save(pedido);

        String url = "https://wa.me/" + ConfiguracionService.telefonoWhatsapp(config.getWhatsapp())
                + "?text=" + URLEncoder.encode(mensajeWhatsapp(pedido), StandardCharsets.UTF_8).replace("+", "%20");
        return new PedidoCreadoDto(pedido.getNumero(), pedido.getTotal(), url);
    }

    /** Cambia el estado y, si el cliente pago en ese momento, registra el pago en la venta del pedido. */
    @Transactional
    public PedidoDto cambiarEstado(Long id, EstadoPedido nuevo, PagoRequest pago) {
        Pedido pedido = pedidos.paraCambiar(id).orElseThrow(() -> new NegocioException("Pedido no encontrado."));
        EstadoPedido actual = pedido.getEstado();
        if (actual == nuevo) {
            if (pago != null) {
                throw new NegocioException("El pedido " + pedido.getNumero()
                        + " ya había cambiado de estado. Revisa si el pago quedó registrado.");
            }
            return aDto(pedido);
        }
        if (actual == EstadoPedido.CANCELADO || actual == EstadoPedido.ENTREGADO) {
            throw new NegocioException("El pedido ya esta " + actual.name().toLowerCase() + ".");
        }
        if (nuevo == EstadoPedido.PENDIENTE) {
            throw new NegocioException("Un pedido no puede volver a pendiente.");
        }
        if (pago != null && nuevo == EstadoPedido.CANCELADO) {
            throw new NegocioException("No se puede registrar un pago al cancelar el pedido.");
        }

        if (actual == EstadoPedido.PENDIENTE && nuevo != EstadoPedido.CANCELADO) {
            // Al confirmar: deja de reservar y se convierte en venta (pendiente de pago).
            pedido.setEstado(nuevo);
            pedidos.flush();
            Cliente cliente = clientes.buscarOCrear(pedido.getNombreCliente(), pedido.getTelefono(),
                    pedido.getDireccion());
            List<VentaItemRequest> items = pedido.getItems().stream()
                    .map(i -> new VentaItemRequest(i.getProducto().getId(), i.getCantidad(), i.getPrecioUnitario(),
                            null, 0))
                    .toList();
            VentaRequest venta = new VentaRequest(cliente.getId(), items, null, 0, 0, null, null,
                    pedido.getObservaciones(), true);
            pedido.setVenta(ventas.crearVenta(venta, pedido.getNumero(), pedido.getCostoDomicilio()));
        } else if (nuevo == EstadoPedido.CANCELADO) {
            // Si ya era venta, se anula y las unidades vuelven al inventario.
            Venta venta = pedido.getVenta();
            if (venta != null && venta.getEstado() == EstadoVenta.ACTIVA) {
                ventas.anular(venta, "Pedido " + pedido.getNumero() + " cancelado");
            }
            pedido.setEstado(nuevo);
        } else {
            pedido.setEstado(nuevo);
        }
        if (pago != null) {
            // Si el pago no es valido, tampoco cambia el estado.
            ventas.abonar(pedido.getVenta().getId(), pago);
        }
        return aDto(pedido);
    }

    @Transactional(readOnly = true)
    public List<PedidoDto> listar() {
        return pedidos.findTop200ByOrderByIdDesc().stream().map(this::aDto).toList();
    }

    @Transactional(readOnly = true)
    public PedidoDto consultar(Long id) {
        return aDto(pedidos.findById(id).orElseThrow(() -> new NegocioException("Pedido no encontrado.")));
    }

    private String mensajeWhatsapp(Pedido p) {
        StringBuilder m = new StringBuilder();
        m.append("Hola, quiero hacer este pedido (").append(p.getNumero()).append("):\n\n");
        for (PedidoItem i : p.getItems()) {
            m.append("• ").append(i.getCantidad()).append(" x ").append(i.getProducto().getNombre());
            if (i.getProducto().isCombo()) {
                m.append(" (set: ").append(combos.deCombo(i.getProducto().getId()).stream()
                        .map(c -> (c.getCantidad() > 1 ? c.getCantidad() + " × " : "") + c.getProducto().getNombre())
                        .collect(Collectors.joining(" + "))).append(")");
            }
            m.append(" — ").append(Pesos.formato(i.getTotal())).append("\n");
        }
        if (p.getCostoDomicilio() > 0) {
            m.append("• Domicilio — ").append(Pesos.formato(p.getCostoDomicilio())).append("\n");
        } else if (p.getTipoEntrega() == TipoEntrega.DOMICILIO) {
            m.append("• Domicilio — gratis\n");
        }
        m.append("\nTotal: ").append(Pesos.formato(p.getTotal())).append("\n");
        m.append("Nombre: ").append(p.getNombreCliente()).append("\n");
        m.append("Entrega: ").append(p.getTipoEntrega() == TipoEntrega.DOMICILIO ? "Domicilio" : "Recoger").append("\n");
        m.append("Pago: ").append(p.getFormaPago() == FormaPagoPedido.ANTICIPADO
                ? "Anticipado por transferencia o Nequi" : "Al recibir o recoger").append("\n");
        if (p.getDireccion() != null) {
            m.append("Dirección: ").append(p.getDireccion()).append("\n");
        }
        if (p.getObservaciones() != null) {
            m.append("Observaciones: ").append(p.getObservaciones()).append("\n");
        }
        return m.toString();
    }

    /** Un pedido pendiente anterior a esta hora ya esta demorado. */
    static LocalDateTime limiteParaConfirmar() {
        return LocalDateTime.now().minusHours(HORAS_PARA_CONFIRMAR);
    }

    private PedidoDto aDto(Pedido p) {
        List<PedidoItemDto> items = p.getItems().stream()
                .map(i -> new PedidoItemDto(i.getProducto().getId(), i.getProducto().getNombre(), i.getCantidad(),
                        i.getPrecioUnitario(), i.getTotal()))
                .toList();
        return new PedidoDto(p.getId(), p.getNumero(), p.getFechaHora(), p.getNombreCliente(), p.getTelefono(),
                p.getTipoEntrega(), p.getFormaPago(), p.getDireccion(), p.getObservaciones(), p.getSubtotal(),
                p.getCostoDomicilio(),
                p.getTotal(), p.getEstado(), p.getVenta() != null ? p.getVenta().getId() : null,
                p.getVenta() != null ? p.getVenta().getNumero() : null,
                p.getVenta() != null ? p.getVenta().getPagado() : 0, p.getVenta() != null ? p.getVenta().getSaldo() : 0,
                p.getEstado() == EstadoPedido.PENDIENTE && p.getFechaHora().isBefore(limiteParaConfirmar()), items);
    }
}
