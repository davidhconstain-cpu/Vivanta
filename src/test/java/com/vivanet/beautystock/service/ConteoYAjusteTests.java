package com.vivanet.beautystock.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.vivanet.beautystock.dto.Dtos.AjusteRequest;
import com.vivanet.beautystock.dto.Dtos.ConteoDto;
import com.vivanet.beautystock.dto.Dtos.ConteoItemRequest;
import com.vivanet.beautystock.dto.Dtos.ConteoRequest;
import com.vivanet.beautystock.entity.Lote;
import com.vivanet.beautystock.entity.MovimientoInventario;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.repository.ComboItemRepository;
import com.vivanet.beautystock.repository.LoteRepository;
import com.vivanet.beautystock.repository.MovimientoInventarioRepository;
import com.vivanet.beautystock.repository.PedidoRepository;
import com.vivanet.beautystock.repository.ProductoRepository;

/** Ajustes con motivo y conteo fisico. */
class ConteoYAjusteTests {

    private final LoteRepository lotes = mock(LoteRepository.class);
    private final MovimientoInventarioRepository movimientos = mock(MovimientoInventarioRepository.class);
    private final ProductoRepository productos = mock(ProductoRepository.class);
    private final ConsecutivoService consecutivos = mock(ConsecutivoService.class);
    private final InventarioService servicio = new InventarioService(lotes, movimientos, mock(PedidoRepository.class),
            productos, mock(ComboItemRepository.class), consecutivos);
    private Lote viejo;
    private Lote nuevo;

    @BeforeEach
    void preparar() {
        Producto p = producto(1L);
        producto(2L);
        viejo = new Lote(p, 2, 1000, "C-0001");
        nuevo = new Lote(p, 3, 1200, "C-0002");
        when(lotes.disponiblesPeps(1L)).thenReturn(List.of(viejo, nuevo));
        when(lotes.disponiblesPeps(2L)).thenReturn(List.of());
        when(lotes.paraCambiar(8L)).thenReturn(Optional.of(nuevo));
        when(consecutivos.siguiente("CF")).thenReturn("CF-0001");
    }

    private Producto producto(Long id) {
        Producto p = mock(Producto.class);
        when(p.getId()).thenReturn(id);
        when(p.getNombre()).thenReturn("Producto " + id);
        when(productos.findById(id)).thenReturn(Optional.of(p));
        return p;
    }

    @Test
    void elAjustePideMotivo() {
        assertThrows(NegocioException.class, () -> servicio.ajustar(new AjusteRequest(1L, -1, "  ", null)));
        verify(movimientos, never()).save(any());
    }

    @Test
    void sePuedeSacarDeUnLotePuntual() {
        servicio.ajustar(new AjusteRequest(1L, -2, "Vencido", 8L));
        assertEquals(2, viejo.getCantidadDisponible());
        assertEquals(1, nuevo.getCantidadDisponible());
        assertThrows(NegocioException.class, () -> servicio.ajustar(new AjusteRequest(1L, -2, "Vencido", 8L)));
        assertThrows(NegocioException.class, () -> servicio.ajustar(new AjusteRequest(2L, -1, "Vencido", 8L)));
    }

    @Test
    void elConteoCorrigeFaltantesYSobrantes() {
        ConteoDto r = servicio.contar(new ConteoRequest(
                List.of(new ConteoItemRequest(1L, 2, 5), new ConteoItemRequest(2L, 4, 0)), "fin de mes"));
        assertEquals(new ConteoDto("CF-0001", 2, 3, 4), r);
        assertEquals(0, viejo.getCantidadDisponible());
        assertEquals(2, nuevo.getCantidadDisponible());
        ArgumentCaptor<MovimientoInventario> m = ArgumentCaptor.forClass(MovimientoInventario.class);
        verify(movimientos, org.mockito.Mockito.times(2)).save(m.capture());
        assertEquals("Conteo físico: fin de mes", m.getValue().getMotivo());
        assertEquals("CF-0001", m.getValue().getReferencia());
    }

    @Test
    void siHuboUnaVentaDespuesDeContarPideContarDeNuevo() {
        NegocioException e = assertThrows(NegocioException.class, () -> servicio.contar(
                new ConteoRequest(List.of(new ConteoItemRequest(1L, 6, 6)), null)));
        assertTrue(e.getMessage().contains("Producto 1"));
        verify(movimientos, never()).save(any());
    }
}
