package com.vivanet.beautystock.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.vivanet.beautystock.dto.Dtos.PagoRequest;
import com.vivanet.beautystock.entity.Cliente;
import com.vivanet.beautystock.entity.EstadoPedido;
import com.vivanet.beautystock.entity.MetodoPago;
import com.vivanet.beautystock.entity.Pedido;
import com.vivanet.beautystock.entity.Venta;
import com.vivanet.beautystock.repository.ComboItemRepository;
import com.vivanet.beautystock.repository.PedidoRepository;

/** El pago del cliente al confirmar o entregar un pedido del catalogo. */
class PagoPedidoTests {

    private static final PagoRequest PAGO = new PagoRequest(20000, MetodoPago.NEQUI);

    private final PedidoRepository repo = mock(PedidoRepository.class);
    private final VentaService ventas = mock(VentaService.class);
    private final ClienteService clientes = mock(ClienteService.class);
    private final PedidoService servicio = new PedidoService(repo, mock(ProductoService.class),
            mock(InventarioService.class), ventas, clientes, mock(ConsecutivoService.class),
            mock(ConfiguracionService.class), mock(ComboItemRepository.class));
    private final Pedido pedido = new Pedido();

    @BeforeEach
    void preparar() {
        Venta venta = mock(Venta.class);
        when(venta.getId()).thenReturn(4L);
        when(repo.paraCambiar(7L)).thenReturn(Optional.of(pedido));
        when(clientes.buscarOCrear(any(), any(), any())).thenReturn(mock(Cliente.class));
        when(ventas.crearVenta(any(), any(), anyLong())).thenReturn(venta);
    }

    @Test
    void alConfirmarSeRegistraElPagoEnLaVenta() {
        servicio.cambiarEstado(7L, EstadoPedido.CONFIRMADO, PAGO);
        assertEquals(EstadoPedido.CONFIRMADO, pedido.getEstado());
        verify(ventas).abonar(4L, PAGO);
    }

    @Test
    void sinPagoQuedaPorCobrarYSePagaAlEntregar() {
        servicio.cambiarEstado(7L, EstadoPedido.CONFIRMADO, null);
        verify(ventas, never()).abonar(any(), any());
        servicio.cambiarEstado(7L, EstadoPedido.ENTREGADO, PAGO);
        verify(ventas).abonar(4L, PAGO);
    }

    @Test
    void conDobleClicNoSeCobraDosVeces() {
        servicio.cambiarEstado(7L, EstadoPedido.CONFIRMADO, PAGO);
        assertThrows(NegocioException.class, () -> servicio.cambiarEstado(7L, EstadoPedido.CONFIRMADO, PAGO));
        verify(ventas).abonar(4L, PAGO);
        verify(ventas).crearVenta(any(), any(), anyLong());
    }

    @Test
    void alCancelarNoSeRecibenPagos() {
        assertThrows(NegocioException.class, () -> servicio.cambiarEstado(7L, EstadoPedido.CANCELADO, PAGO));
        assertEquals(EstadoPedido.PENDIENTE, pedido.getEstado());
    }
}
