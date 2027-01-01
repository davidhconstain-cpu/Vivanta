package com.vivanet.beautystock.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.vivanet.beautystock.entity.EstadoPedido;
import com.vivanet.beautystock.entity.FormaPagoPedido;
import com.vivanet.beautystock.entity.Frecuencia;
import com.vivanet.beautystock.entity.MetodoPago;
import com.vivanet.beautystock.entity.TipoDescuento;
import com.vivanet.beautystock.entity.TipoEntrega;
import com.vivanet.beautystock.entity.TipoMovimiento;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Objetos que viajan entre el navegador y el servidor (JSON).
 * Los "...Request" llegan desde el navegador; el resto se envia como respuesta.
 */
public final class Dtos {

    private Dtos() {
    }

    // ---------- Productos ----------

    public record CategoriaDto(Long id, @NotBlank String nombre,
            /** Destacada en el catalogo y su foto (ImagenCatalogo), si tiene. */
            boolean destacada, Long imagenId) {
    }

    // ---------- Contenido del catalogo ----------

    public record PromocionDto(Long id, int orden, String marca, @NotBlank String titulo, String texto,
            Long productoId, boolean activa, Long imagenId) {
    }

    public record PromocionPublicaDto(String marca, String titulo, String texto, Long productoId, String imagenUrl) {
    }

    public record CategoriaDestacadaDto(String nombre, String imagenUrl) {
    }

    public record ProductoRequest(
            @NotBlank String nombre,
            @NotBlank String marca,
            Long categoriaId,
            String descripcion,
            @Min(0) long costo,
            @Min(0) long precioVenta,
            @Min(0) int stockMinimo,
            /** Oferta opcional: vacio = sin oferta. */
            @Min(0) Long precioOferta,
            LocalDate ofertaDesde,
            LocalDate ofertaHasta,
            /** Solo para sets: los productos que incluye. */
            List<@Valid ComponenteRequest> componentes,
            /** Mostrarlo en el catalogo Perla. Vacio = no cambiarlo. */
            Boolean enPerla,
            /** Codigo en la revista de la marca. Vacio (null) = no cambiarlo; "" = quitarlo. */
            @Size(max = 30) String codigoRevista) {
    }

    /** Lo minimo de un producto de revista para poder escogerlo en una compra. */
    public record ProductoRevistaDto(Long id, String codigo, String nombre, String marca, String codigoRevista,
            long costo) {
    }

    public record ComponenteRequest(@NotNull Long productoId, @Min(1) int cantidad) {
    }

    public record ComponenteDto(Long productoId, String codigo, String nombre, int cantidad, long precioActual,
            long disponible) {
    }

    public record ProductoDto(
            Long id, String codigo, String nombre, String marca,
            Long categoriaId, String categoriaNombre, String descripcion,
            long costo, long precioVenta, long precioSugerido, int stockMinimo, boolean activo,
            long existencias, long reservado, long disponible, boolean stockBajo,
            List<Long> imagenes,
            Long precioOferta, LocalDate ofertaDesde, LocalDate ofertaHasta,
            /** Si la oferta aplica hoy y el precio que se cobra hoy. */
            boolean ofertaActiva, long precioActual,
            /** Sets: lo que incluye y cuanto costaria por separado. */
            boolean combo, List<ComponenteDto> componentes, long precioSeparado,
            /** Se vende en el catalogo de bisuteria Perla. */
            boolean enPerla,
            /** Codigo en la revista de la marca, si lo tiene. */
            String codigoRevista) {
    }

    public record HistorialPrecioDto(LocalDateTime fecha, long precioAnterior, long precioNuevo) {
    }

    // ---------- Inventario ----------

    public record LoteDto(Long id, LocalDateTime fecha, String origen, int cantidadInicial,
            int cantidadDisponible, long costoUnitario, LocalDate vence) {
    }

    /** Unidades que quedan de un lote con fecha de vencimiento. */
    public record VencimientoDto(Long loteId, Long productoId, String productoNombre, int cantidad, LocalDate vence) {
    }

    /** Fecha de vencimiento de un lote; vacia para quitarla. */
    public record VencimientoRequest(LocalDate vence) {
    }

    /** Lo contado en la tienda y lo que decia el sistema en ese momento. */
    public record ConteoItemRequest(@NotNull Long productoId, @Min(0) @Max(100000) int contado, @Min(0) long sistema) {
    }

    public record ConteoRequest(@NotEmpty @Size(max = 3000) List<@Valid ConteoItemRequest> items,
            @Size(max = 150) String nota) {
    }

    /** Resultado del conteo: productos corregidos y unidades que faltaron o sobraron. */
    public record ConteoDto(String numero, int corregidos, int faltaron, int sobraron) {
    }

    public record MovimientoDto(Long id, LocalDateTime fecha, Long productoId, String productoCodigo,
            String productoNombre, TipoMovimiento tipo, int cantidad, String referencia, String motivo) {
    }

    /**
     * Una linea de la trazabilidad (kardex) de un producto: el movimiento, de que documento viene,
     * con quien (proveedor o cliente), cuantas unidades entraron o salieron y cuantas quedaron.
     */
    public record KardexFilaDto(LocalDateTime fecha, TipoMovimiento tipo, String referencia,
            String documento, Long documentoId, String tercero, Long valorUnitario, String motivo,
            int entrada, int salida, long saldo) {
    }

    public record KardexDto(Long productoId, String codigo, String nombre, LocalDate desde, LocalDate hasta,
            long saldoInicial, long entradas, long salidas, long saldoFinal, long existenciasActuales,
            List<KardexFilaDto> filas) {
    }

    public record AjusteRequest(@NotNull Long productoId, int cantidad,
            @NotBlank(message = "Escribe el motivo del ajuste.") @Size(max = 200) String motivo,
            /** Solo en salidas: lote del que se saca. Vacio = el mas antiguo primero. */
            Long loteId) {
    }

    // ---------- Compras ----------

    public record CompraItemRequest(@NotNull Long productoId, @Min(1) int cantidad, @Min(0) long costoUnitario,
            LocalDate vence) {
    }

    public record CompraRequest(
            LocalDate fecha,
            String proveedor,
            @NotEmpty List<@Valid CompraItemRequest> items,
            @Min(0) long costosAdicionales,
            String notaCostosAdicionales,
            @Min(0) long montoPagado,
            MetodoPago metodoPago,
            LocalDate fechaVencimiento,
            boolean actualizarPrecios,
            /** Si se esta recibiendo un pedido en transito: su id y la version que se vio en pantalla. */
            Long transitoId, LocalDateTime transitoVersion,
            /** Lo que no llego: si sigue en camino (o ya no llega) y cuando se espera. */
            Boolean faltantesSiguen, LocalDate faltantesLlegan) {
    }

    public record CompraItemDto(Long productoId, String productoCodigo, String productoNombre,
            int cantidad, long costoUnitario, long subtotal, LocalDate vence) {
    }

    public record PagoDto(Long id, String numero, LocalDateTime fecha, long valor, MetodoPago metodo,
            String documento) {
    }

    public record CompraDto(Long id, String numero, LocalDate fecha, String proveedor, long total,
            long costosAdicionales, String notaCostosAdicionales, long pagado, long saldo,
            LocalDate fechaVencimiento, List<CompraItemDto> items, List<PagoDto> pagos,
            boolean anulada, String motivoAnulacion, LocalDateTime fechaAnulacion) {
    }

    public record PagoRequest(@Min(1) long valor, @NotNull MetodoPago metodo) {
    }

    /** Una fila valida del archivo de compra, ya cruzada con el producto registrado. */
    public record LineaArchivoCompraDto(int fila, Long productoId, String codigo, String productoNombre,
            int cantidad, long costoUnitario, boolean costoDelArchivo, String descripcion) {
    }

    /** Resultado de leer el archivo: lo que se puede cargar y lo que hay que corregir (fila y motivo). */
    public record ArchivoCompraDto(List<LineaArchivoCompraDto> lineas, List<String> errores, int filasLeidas) {
    }

    // ---------- Compras en transito (pedidos que aun no llegan) ----------

    public record TransitoItemRequest(@NotNull Long productoId, @Min(1) @Max(100000) int cantidad,
            @Min(0) @Max(1000000000L) long costoUnitario, @Size(max = 200) String descripcion) {
    }

    public record TransitoRequest(LocalDate fechaPedido, LocalDate fechaEstimada,
            @Size(max = 150) String proveedor, @Size(max = 500) String nota,
            @NotEmpty @Size(max = 500) List<@Valid TransitoItemRequest> items) {
    }

    public record TransitoItemDto(Long productoId, String productoCodigo, String productoNombre,
            boolean productoActivo, int cantidad, long costoUnitario, long subtotal, String descripcion) {
    }

    public record TransitoDto(Long id, String numero, LocalDate fechaPedido, LocalDate fechaEstimada,
            String proveedor, String nota, int unidades, long total, LocalDateTime creadaEn,
            /** Cambia cada vez que el pedido se modifica o se recibe una parte. */
            LocalDateTime version, List<TransitoItemDto> items) {
    }

    // ---------- Clientes ----------

    public record ClienteRequest(@NotBlank String nombre, String telefono, String direccion,
            String documento, Long limiteCredito) {
    }

    public record ClienteDto(Long id, String nombre, String telefono, String direccion, String documento,
            Long limiteCredito, long saldo, LocalDateTime ultimaCompra) {
    }

    public record ClienteDetalleDto(ClienteDto cliente, List<VentaDto> ventas, List<PagoDto> pagos) {
    }

    // ---------- Ventas ----------

    public record VentaItemRequest(@NotNull Long productoId, @Min(1) int cantidad, @Min(0) long precioUnitario,
            TipoDescuento descuentoTipo, @Min(0) long descuentoValor) {
    }

    public record VentaRequest(
            Long clienteId,
            @NotEmpty List<@Valid VentaItemRequest> items,
            TipoDescuento descuentoTipo,
            @Min(0) long descuentoValor,
            @Min(0) long montoPagado,
            MetodoPago metodoPago,
            LocalDate fechaVencimiento,
            String notas,
            /** true cuando el usuario ya vio las advertencias y decidio continuar. */
            boolean confirmarAdvertencias) {
    }

    public record VentaItemDto(Long productoId, String productoCodigo, String productoNombre, int cantidad,
            long precioLista, long precioUnitario, long descuento, long total, long costo) {
    }

    public record VentaDto(Long id, String numero, LocalDateTime fechaHora, Long clienteId, String clienteNombre,
            String clienteTelefono, long subtotal, long descuentoGlobal, long cargoDomicilio, long total,
            long costoTotal, long utilidad, long pagado, long saldo, LocalDate fechaVencimiento, String estado,
            String motivoAnulacion, LocalDateTime fechaAnulacion, String notas, String pedidoNumero,
            List<VentaItemDto> items, List<PagoDto> pagos) {
    }

    public record AnularRequest(@NotBlank String motivo) {
    }

    // ---------- Pedidos ----------

    public record PedidoItemRequest(@NotNull Long productoId, @Min(1) int cantidad) {
    }

    public record PedidoRequest(
            @NotBlank String nombre,
            @NotBlank String telefono,
            @NotNull TipoEntrega tipoEntrega,
            FormaPagoPedido formaPago,
            String direccion,
            String observaciones,
            @NotEmpty List<@Valid PedidoItemRequest> items) {
    }

    public record PedidoItemDto(Long productoId, String productoNombre, int cantidad, long precioUnitario,
            long total) {
    }

    public record PedidoDto(Long id, String numero, LocalDateTime fechaHora, String nombreCliente, String telefono,
            TipoEntrega tipoEntrega, FormaPagoPedido formaPago, String direccion, String observaciones,
            long subtotal, long costoDomicilio,
            long total, EstadoPedido estado, Long ventaId, String ventaNumero,
            /** Lo pagado y lo que falta de su venta; en saldo va 0 si no hay venta o esta anulada. */
            long pagado, long saldo,
            /** Pendiente de confirmar hace mas de 24 horas. */
            boolean demorado, List<PedidoItemDto> items) {
    }

    public record PedidoCreadoDto(String numero, long total, String whatsappUrl) {
    }

    /** El pago es opcional: lo que el cliente entrego al confirmar o al recibir el pedido. */
    public record EstadoPedidoRequest(@NotNull EstadoPedido estado, @Valid PagoRequest pago) {
    }

    // ---------- Configuracion y catalogo ----------

    public record ConfiguracionDto(
            String nombreNegocio, String telefono, String whatsapp, String direccion, String correo,
            String horarios, String instagram, String facebook, String tiktok,
            @Min(0) int porcentajeIncremento, @Min(0) long costoDomicilio,
            boolean catalogoHabilitado, boolean mostrarAgotados, String notasRecibo,
            boolean reciboMostrarLogo, boolean reciboMostrarDireccion, boolean reciboMostrarTelefono,
            boolean reciboMostrarCliente, boolean tieneLogo,
            @Min(0) long metaVentasMes, @Min(0) long metaUtilidadMes,
            /** Domicilio gratis desde este valor del pedido (0 = nunca). */
            @Min(0) long envioGratisDesde,
            /** Marca: frase y color se editan aqui; los logos se suben aparte (solo lectura). */
            @Size(max = 120, message = "debe tener máximo 120 caracteres") String frase,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "debe ser un color como #C65360") String colorPrincipal,
            String logoUrl, String logoBlancoUrl, String iconoUrl,
            /** Como pagar (Nequi, cuenta): sale en la cuenta de cobro. */
            @Size(max = 500, message = "debe tener máximo 500 caracteres") String datosPago) {
    }

    /** Lo que identifica al negocio (login, paginas de error, encabezado del admin). Es publico. */
    public record MarcaDto(String nombreNegocio, String frase, String colorPrincipal, String logoUrl,
            String logoBlancoUrl, String iconoUrl) {
    }

    public record PoliticaDto(@NotBlank(message = "es obligatorio") @Size(max = 150, message = "debe tener máximo 150 caracteres") String titulo,
            @Size(max = 30000, message = "es demasiado largo") String texto) {
    }

    public record NegocioPublicoDto(String nombreNegocio, String telefono, String whatsapp, String direccion,
            String correo, String horarios, String instagram, String facebook, String tiktok,
            long costoDomicilio, boolean tieneLogo, long envioGratisDesde,
            String frase, String colorPrincipal, String logoUrl, String logoBlancoUrl, String iconoUrl) {
    }

    public record ProductoCatalogoDto(Long id, String nombre, String marca, String categoria, String descripcion,
            long precio, int disponible, List<Long> imagenes,
            /** Con oferta activa: precio normal (tachado) y ultimo dia; si no, 0 y null. */
            long precioAntes, LocalDate ofertaHasta,
            /** Sets: "Kaiak Clasico, Kaiak Aventura" y el precio de comprarlos por separado. */
            boolean combo, String incluye, long precioSeparado,
            /** Sets: cada producto que incluye, con su foto, para el detalle del catalogo. */
            List<ProductoDelSetDto> productosDelSet) {
    }

    public record ProductoDelSetDto(String nombre, int cantidad, long precio, Long imagenId) {
    }

    public record CatalogoDto(boolean habilitado, NegocioPublicoDto negocio, List<ProductoCatalogoDto> productos,
            List<PromocionPublicaDto> promociones, List<CategoriaDestacadaDto> categoriasDestacadas) {
    }

    // ---------- Panel ----------

    /** Alerta del panel: titulo, detalle, etiqueta corta ("Agotado", "En 3 dias") y vista a la que lleva. */
    public record AlertaDto(String tipo, String titulo, String detalle, String etiqueta, String vista) {
    }

    public record PanelDto(long ventasHoy, long utilidadHoy, int numeroVentasHoy, long ventasMes, long utilidadMes,
            long cuentasPorCobrar, long cuentasPorPagar, long unidadesInventario, long valorInventario,
            long pedidosPendientes, List<AlertaDto> alertas,
            /** Para la guia de primeros pasos del panel. */
            boolean whatsappConfigurado, int productosActivos,
            long metaVentasMes, long metaUtilidadMes, long clientesConSaldo) {
    }

    // ---------- Cuenta del administrador ----------

    public record CambiarClaveRequest(String actual, String nueva, String confirmacion) {
    }

    // ---------- Gastos y retiros ----------

    public record GastoRequest(@NotNull(message = "es obligatoria") LocalDate fecha, @NotBlank(message = "es obligatorio") String concepto, @Min(value = 1, message = "debe ser mayor que cero") long valor,
            MetodoPago metodo,
            /** false = queda pendiente de pago (vence en "fecha"). */
            boolean pagado) {
    }

    public record PagarGastoRequest(@NotNull(message = "es obligatoria") LocalDate fechaPago, MetodoPago metodo) {
    }

    public record GastoDto(Long id, LocalDate fecha, String concepto, long valor, MetodoPago metodo, boolean pagado,
            LocalDate fechaPago, Long recurrenteId) {
    }

    public record RetiroRequest(@NotNull(message = "es obligatoria") LocalDate fecha, @Min(value = 1, message = "debe ser mayor que cero") long valor, @NotBlank(message = "es obligatorio") String motivo, MetodoPago metodo) {
    }

    public record RetiroDto(Long id, LocalDate fecha, long valor, String motivo, MetodoPago metodo) {
    }

    public record GastoRecurrenteRequest(@NotBlank(message = "es obligatorio") String concepto, @Min(value = 1, message = "debe ser mayor que cero") long valor, @NotNull(message = "es obligatoria") Frecuencia frecuencia,
            @NotNull(message = "es obligatoria") LocalDate proximaFecha, boolean activo) {
    }

    public record GastoRecurrenteDto(Long id, String concepto, long valor, Frecuencia frecuencia, LocalDate proximaFecha,
            boolean activo) {
    }

    /** Todo lo de la pantalla de gastos: pendientes (de cualquier fecha) y lo pagado en el rango. */
    public record GastosDto(List<GastoDto> pendientes, List<GastoDto> gastos, List<RetiroDto> retiros,
            List<GastoRecurrenteDto> recurrentes, long totalGastos, long totalRetiros, long totalPendiente) {
    }

    // ---------- Reportes ----------

    /**
     * Totales de un rango de fechas. "ventas" incluye el domicilio cobrado; la utilidad no.
     * "gastos" son los gastos pagados en el rango; los retiros van aparte y no son gastos.
     */
    public record ResumenReporteDto(long ventas, long utilidad, int numeroVentas, long unidades, long descuentos,
            long domicilios, long compras, long costosAdicionales, int numeroCompras, long gastos, long retiros,
            /** Lo que queda despues de gastos: utilidad - gastos pagados - costos adicionales de compras. */
            long utilidadNeta) {
    }

    /** Una fila del reporte por dia, semana o mes. */
    public record PeriodoReporteDto(String etiqueta, LocalDate desde, LocalDate hasta, long ventas, long utilidad,
            int numeroVentas, long compras, long gastos, long retiros) {
    }

    /** Lo vendido de un producto en el rango (ya con su parte del descuento global de cada venta). */
    public record ProductoReporteDto(Long id, String nombre, String marca, long unidades, long ventas, long utilidad) {
    }

    public record ReporteDto(LocalDate desde, LocalDate hasta, String agrupar, ResumenReporteDto resumen,
            /** Periodo con el que se compara. */
            LocalDate compDesde, LocalDate compHasta, ResumenReporteDto comparacion,
            List<PeriodoReporteDto> periodos, List<ProductoReporteDto> productos) {
    }
}
